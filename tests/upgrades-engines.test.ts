import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NetlistSchema, type Netlist } from '../packages/shared-schemas/src/index';
import { projectStorage } from '../packages/database-catalog/src/index';
import { parseIesFile, interpolateIesCandela } from '../packages/app-client/src/lighting/iesParser';
import {
  buildLightingPanelNetlist,
  computePhotometricGrid,
  createManualLuminaire,
} from '../packages/app-client/src/lighting/lightingEngine';
import {
  createDefaultDaylightConfig,
  createDefaultRooms,
  type LightingRoom,
} from '../packages/app-client/src/lighting/lightingTypes';
import { calculateLoadScheduleSummary, type LoadScheduleItem } from '../packages/app-client/src/sizing/aea90364Engine';
import { runSchematicErc } from '../packages/app-client/src/schematic/schematicErc';
import { BUILTIN_CIRCUITS } from '../packages/app-client/src/templates/builtin-circuits';
import { buildCsvContent } from '../packages/app-client/src/utils/csvExporter';

const SAMPLE_IES = `IESNA:LM-63-2002
[MANUFAC] Acme Iluminacion
[LUMINAIRE] Campana LED 100W
[LUMCAT] HB-100-IND
TILT=NONE
1 15000 1 5 1 1 2 0.4 0.4 0.12
1 1 100
0 30 60 90 120
0
4500 3800 1800 100 0
`;

describe('Upgrades Técnicos — Motores IES, Emergencia, Planilla R-S-T, ERC, CSV y Persistencia', () => {
  it('iesParser: parsea archivo IESNA LM-63 válido e interpola candelas correctamente', () => {
    const spec = parseIesFile(SAMPLE_IES, 'campana-100.ies');
    expect(spec.brand).toBe('Acme Iluminacion');
    expect(spec.name).toContain('Campana LED 100W');
    expect(spec.code).toBe('HB100');
    expect(spec.watts).toBe(100);
    expect(spec.lumens).toBe(15000);
    expect(spec.iesCandelaCurve?.length).toBe(5);
    expect(interpolateIesCandela(spec.iesCandelaCurve!, 15)).toBeCloseTo(4150, 0);

    expect(() => parseIesFile('INVALID FILE WITHOUT HEADER', 'bad.ies')).toThrow(/TILT=/i);
    expect(() => parseIesFile('TILT=NONE\n1 2 3\n', 'short.ies')).toThrow(/incompleto/i);
  });

  it('lightingEngine Modo Emergencia: filtra solo luminarias de emergencia y evalúa J 20-27 (1 lx vs 5 lx)', () => {
    const base = createDefaultRooms()[0];
    const room: LightingRoom = {
      ...base,
      id: 'room-emerg',
      name: 'Pasillo Salida',
      lengthM: 6,
      widthM: 3,
      heightM: 3,
      mountHeightM: 2.9,
      workPlaneM: 0,
      placementMode: 'manual',
      obstacles: [],
      windows: [],
    };
    const normalOnly = [createManualLuminaire(room, 3, 1.5, 'panel-led-40')];
    const emergDl = { ...createDefaultDaylightConfig(), scenario: 'night' as const, emergencyMode: true, emergencyMinLux: 1 as const };

    const failNormal = computePhotometricGrid([room], normalOnly, emergDl);
    expect(failNormal.rooms[0].eMin).toBe(0);
    expect(failNormal.rooms[0].compliant).toBe(false);

    const withEmergency = [
      createManualLuminaire(room, 1.8, 1.5, 'emergency-6'),
      createManualLuminaire(room, 4.2, 1.5, 'emergency-6'),
    ];
    const okAt1Lux = computePhotometricGrid([room], withEmergency, emergDl);
    expect(okAt1Lux.rooms[0].eMin).toBeGreaterThanOrEqual(1);
    expect(okAt1Lux.rooms[0].compliant).toBe(true);

    // Con umbral estricto de 5 lx en recinto amplio, una sola luminaria de emergencia básica no alcanza 5 lx mínimos
    const largeRoom: LightingRoom = { ...room, lengthM: 14, widthM: 8, heightM: 4.5, mountHeightM: 4.2 };
    const highRiskDl = { ...emergDl, emergencyMinLux: 5 as const };
    const lowAt5Lux = computePhotometricGrid([largeRoom], [createManualLuminaire(largeRoom, 2, 2, 'emergency-6')], highRiskDl);
    expect(lowAt5Lux.rooms[0].eMin).toBeLessThan(5);
    expect(lowAt5Lux.rooms[0].compliant).toBe(false);
  });

  it('buildLightingPanelNetlist: genera netlist válido para Tablero 2D multi-recinto', () => {
    const rooms = createDefaultRooms();
    const lums = rooms.map((r) => createManualLuminaire(r, r.originX + 2, r.originY + 2, r.luminaireId));
    const nl = buildLightingPanelNetlist(rooms, lums);
    const parsed = NetlistSchema.parse(nl);

    expect(parsed.nodes.some((n) => n.tag === 'Q0')).toBe(true);
    expect(parsed.nodes.some((n) => n.tag === 'ID1')).toBe(true);
    const circuitBreakers = parsed.nodes.filter((n) => n.category === 'mcb_1p' && /^Q[1-9]\d*$/.test(n.tag));
    expect(circuitBreakers.length).toBe(rooms.length);
  });

  it('calculateLoadScheduleSummary: planilla vacía segura, reparto R-S-T balanceado y banco kVAr', () => {
    const empty = calculateLoadScheduleSummary([], 0.95);
    expect(empty.totalWatts).toBe(0);
    expect(empty.weightedCosPhi).toBe(1);
    expect(empty.capacitorKvarRequired).toBe(0);
    expect(Number.isNaN(empty.imbalancePct)).toBe(false);

    const balancedInputs: LoadScheduleItem[] = [
      { id: '1', tag: 'C1', description: 'Ilum 1', phases: '1F', powerW: 2200, cosPhi: 0.96, voltageV: 220, currentA: 10.4, sectionMm2: 2.5, breakerLabel: 'C16', deltaVPercent: 1.1 },
      { id: '2', tag: 'C2', description: 'Ilum 2', phases: '1F', powerW: 2200, cosPhi: 0.96, voltageV: 220, currentA: 10.4, sectionMm2: 2.5, breakerLabel: 'C16', deltaVPercent: 1.1 },
      { id: '3', tag: 'C3', description: 'Ilum 3', phases: '1F', powerW: 2200, cosPhi: 0.96, voltageV: 220, currentA: 10.4, sectionMm2: 2.5, breakerLabel: 'C16', deltaVPercent: 1.1 },
    ];
    const balanced = calculateLoadScheduleSummary(balancedInputs, 0.95);
    expect(balanced.items.map((i) => i.phaseAssign)).toEqual(['R', 'S', 'T']);
    expect(balanced.imbalancePct).toBe(0);
    expect(balanced.balancedOk).toBe(true);
    expect(balanced.capacitorKvarRequired).toBe(0);

    const unbalancedInductive: LoadScheduleItem[] = [
      { id: 'm1', tag: 'M1', description: 'Motor Bajo PF', phases: '3F', powerW: 10000, cosPhi: 0.72, voltageV: 380, currentA: 21.1, sectionMm2: 4, breakerLabel: 'D25', deltaVPercent: 1.4 },
      { id: 't1', tag: 'T1', description: 'Carga R pura', phases: '1F', phaseAssign: 'R', powerW: 4000, cosPhi: 0.8, voltageV: 220, currentA: 22.7, sectionMm2: 4, breakerLabel: 'C25', deltaVPercent: 1.8 },
    ];
    const reactive = calculateLoadScheduleSummary(unbalancedInductive, 0.95);
    expect(reactive.imbalancePct).toBeGreaterThan(15);
    expect(reactive.balancedOk).toBe(false);
    expect(reactive.weightedCosPhi).toBeLessThan(0.95);
    expect(reactive.capacitorKvarRequired).toBeGreaterThan(3);
    expect(reactive.suggestedCapacitorStepKvar).toBeGreaterThanOrEqual(reactive.capacitorKvarRequired);
  });

  it('runSchematicErc: detecta tags duplicados, contactos huérfanos, falta retorno/fuente y circuito sano', () => {
    const cleanTpl = BUILTIN_CIRCUITS.find((c) => c.id === '01-arranque-directo');
    expect(cleanTpl).toBeDefined();
    const cleanIssues = runSchematicErc(cleanTpl!.netlist);
    expect(cleanIssues.filter((i) => i.severity === 'error')).toEqual([]);

    const broken: Netlist = {
      name: 'Fallos',
      sheets: [{ id: 'sheet-1', name: 'H1' }],
      nodes: [
        { id: 'q1', tag: 'Q1', category: 'mcb_3p', symbolId: 'mcb-3p', state: {}, sheetId: 'sheet-1', x: 0, y: 0, dinWidthMm: 54, powerLossW: 3, thermalZone: 'protection' },
        { id: 'q1b', tag: 'Q1', category: 'mcb_3p', symbolId: 'mcb-3p', state: {}, sheetId: 'sheet-1', x: 100, y: 0, dinWidthMm: 54, powerLossW: 3, thermalZone: 'protection' },
        { id: 'k_orph', tag: 'K_NO', linkedTag: 'KM99', category: 'auxiliary_relay', symbolId: 'contact-no', state: {}, sheetId: 'sheet-1', x: 200, y: 0, dinWidthMm: 18, powerLossW: 1, thermalZone: 'control_logic' },
        { id: 'k_coil', tag: 'KM2', category: 'contactor', symbolId: 'coil-a1-a2', state: {}, sheetId: 'sheet-1', x: 300, y: 0, dinWidthMm: 45, powerLossW: 2.5, thermalZone: 'power_switching' },
      ],
      wires: [{ fromNode: 'q1', fromPin: '1', toNode: 'k_coil', toPin: 'A1' }],
    };
    const issues = runSchematicErc(broken);
    const codes = new Set(issues.map((i) => i.code));
    expect(codes.has('MISSING_POWER_SOURCE')).toBe(true);
    expect(codes.has('DUPLICATE_TAG')).toBe(true);
    expect(codes.has('ORPHAN_LINKED_CONTACT')).toBe(true);
    expect(codes.has('MISSING_RETURN')).toBe(true);
    expect(codes.has('FLOATING_NODE')).toBe(true);
  });

  it('buildCsvContent: agrega BOM UTF-8, usa delimitador ";" y escapa comillas/saltos', () => {
    const csv = buildCsvContent(
      ['Código', 'Descripción;Nota'],
      [['C1', 'LED "Alta" Potencia; IP65\nInterior']]
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Código;"Descripción;Nota"');
    expect(csv).toContain('C1;"LED ""Alta"" Potencia; IP65\nInterior"');
  });

  it('projectStorage: round-trip con lightingProject y compatibilidad retroactiva sin lightingProject', () => {
    const cleanPath = resolve(__dirname, 'golden-circuits', '01-arranque-directo.json');
    const netlist = NetlistSchema.parse(JSON.parse(readFileSync(cleanPath, 'utf-8')));
    const lightingBundle = { rooms: createDefaultRooms(), daylight: createDefaultDaylightConfig() };

    const snap = projectStorage.createProjectSnapshot('Planta Norte', netlist, undefined, undefined, lightingBundle);
    const raw = projectStorage.serializeProject(snap);
    const restored = projectStorage.deserializeProject(raw);
    expect(restored.lightingProject).toEqual(lightingBundle);

    const legacySnap = projectStorage.createProjectSnapshot('Legacy', netlist);
    const legacyRestored = projectStorage.deserializeProject(projectStorage.serializeProject(legacySnap));
    expect(legacyRestored.lightingProject).toBeUndefined();
    expect(legacyRestored.netlist.nodes.length).toBe(netlist.nodes.length);
  });
});
