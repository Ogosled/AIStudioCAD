import { describe, it, expect } from 'vitest';
import { NetlistSchema, type SymbolMeta } from '../packages/shared-schemas/src/index';
import { simulateStep } from '../packages/simulation-engine/src/index';
import { getSymbolById, registerCustomSymbols } from '../packages/symbol-assets/src/index';
import { BUILTIN_CIRCUITS } from '../packages/app-client/src/templates/builtin-circuits';
import {
  auditActiveNetlistAea,
  buildLoadSchedulePanelNetlist,
  calculateLoadScheduleSummary,
  type LoadScheduleItem,
} from '../packages/app-client/src/sizing/aea90364Engine';
import { computePhotometricGrid, createManualLuminaire } from '../packages/app-client/src/lighting/lightingEngine';
import { createDefaultDaylightConfig, createDefaultRooms } from '../packages/app-client/src/lighting/lightingTypes';
import { generateLightingPlanDxf } from '../packages/app-client/src/lighting/lightingDxfExporter';
import { buildAutoReportDraft } from '../packages/app-client/src/lighting/lightingReportData';

describe('Upgrades Técnicos Ronda 2 — Símbolos, UGR, Rotación, Planilla Tablero e Inrush/Térmico', () => {
  it('#6 registerCustomSymbols + getSymbolById: resuelve símbolos personalizados y sus pines', () => {
    const custom: SymbolMeta = {
      id: 'custom-test-vfd',
      name: 'Variador VFD Custom',
      category: 'contactor',
      dinWidthMm: 72,
      powerLossW: 12,
      thermalZone: 'power_switching',
      pins: [
        { id: 'L1', label: 'L1', x: 20, y: 0, type: 'power' },
        { id: 'U', label: 'U', x: 20, y: 80, type: 'power' },
      ],
    };
    registerCustomSymbols([custom]);
    const found = getSymbolById('custom-test-vfd');
    expect(found).toBeDefined();
    expect(found?.dinWidthMm).toBe(72);
    expect(found?.pins.map((p) => p.id)).toEqual(['L1', 'U']);
    registerCustomSymbols([]);
    expect(getSymbolById('custom-test-vfd')).toBeUndefined();
  });

  it('#5 y #7 Fotometría UGR, W/m² y rotación de luminaria lineal en cálculo y DXF', () => {
    const room = { ...createDefaultRooms()[0], lengthM: 12, widthM: 8, placementMode: 'manual' as const, obstacles: [], windows: [] };
    const dl = createDefaultDaylightConfig();
    const batten0 = { ...createManualLuminaire(room, 6, 4, 'batten-ip65-45'), rotationDeg: 0 };
    const batten90 = { ...batten0, rotationDeg: 90 };

    const grid0 = computePhotometricGrid([room], [batten0], dl);
    const grid90 = computePhotometricGrid([room], [batten90], dl);

    expect(grid0.rooms[0].powerDensityWm2).toBeGreaterThan(0);
    expect(grid0.rooms[0].powerDensityPer100Lx).toBeGreaterThan(0);
    expect(grid0.rooms[0].estimatedUgr).toBeGreaterThanOrEqual(10);
    expect(grid0.rooms[0].estimatedUgr).toBeLessThanOrEqual(30);
    expect(typeof grid0.rooms[0].ugrCompliant).toBe('boolean');

    // Al rotar 90°, una celda a lo largo del eje X vs Y cambia su relación respecto a 0°
    const east0 = grid0.cells.find((c) => c.x > 8.5 && Math.abs(c.y - 4) < 0.8);
    const east90 = grid90.cells.find((c) => c.x > 8.5 && Math.abs(c.y - 4) < 0.8);
    expect(east0 && east90).toBeTruthy();
    expect(east0!.lux).not.toBe(east90!.lux);

    const audits = auditActiveNetlistAea(BUILTIN_CIRCUITS[1].netlist);
    const draft = buildAutoReportDraft([room], [batten90], grid90, dl, audits);
    const dxf = generateLightingPlanDxf([room], [batten90], grid90, draft.meta, dl, audits);
    expect(dxf).toContain('LUMINARIAS');
  });

  it('#2 y #4 buildLoadSchedulePanelNetlist + auditActiveNetlistAea: incluye banco kVAr y protNodeId', () => {
    const audits = auditActiveNetlistAea(BUILTIN_CIRCUITS[1].netlist, 25);
    const motorAudit = audits.find((a) => a.phases === '3F');
    expect(motorAudit?.protNodeId).toBeTruthy();
    expect(motorAudit?.recommendedInA).toBeGreaterThan(0);

    const items: LoadScheduleItem[] = [
      { id: 'c1', tag: 'M1', description: 'Bomba 7.5kW', phases: '3F', powerW: 7500, cosPhi: 0.72, voltageV: 380, currentA: 15.8, sectionMm2: 4, breakerLabel: 'D20', deltaVPercent: 1.5 },
      { id: 'c2', tag: 'I1', description: 'Alumbrado', phases: '1F', powerW: 1200, cosPhi: 0.92, voltageV: 220, currentA: 5.9, sectionMm2: 1.5, breakerLabel: 'C10', deltaVPercent: 0.9 },
    ];
    const summary = calculateLoadScheduleSummary(items, 0.95);
    expect(summary.suggestedCapacitorStepKvar).toBeGreaterThan(0);

    const panelNl = buildLoadSchedulePanelNetlist(summary.items, summary);
    const parsed = NetlistSchema.parse(panelNl);
    expect(parsed.nodes.some((n) => n.tag === 'Q_CAP')).toBe(true);
    expect(parsed.nodes.some((n) => n.tag === 'KM_CAP')).toBe(true);
    expect(parsed.nodes.some((n) => n.tag === 'Q1')).toBe(true);
    expect(parsed.nodes.some((n) => n.tag === 'Q2')).toBe(true);
  });

  it('#9 Simulación Física: pico de arranque (Inrush <= 800ms) y disparo térmico automático cuando I > Ir', () => {
    const baseTpl = structuredClone(BUILTIN_CIRCUITS.find((c) => c.id === '01-arranque-directo')!.netlist);
    // Energizar KM1 directamente cerrando S1 momentáneo y probando Inrush + Guardamotor subdimensionado
    const motor = baseTpl.nodes.find((n) => n.category === 'motor_3ph')!;
    const q1 = baseTpl.nodes.find((n) => n.tag === 'Q1')!;
    const s1 = baseTpl.nodes.find((n) => n.tag === 'S1')!;
    s1.state['pressed'] = true;
    s1.state['closed'] = true;
    motor.ratedCurrentA = 20;
    motor.state['nominalCurrentA'] = 20;
    motor.state['simulateInrush'] = true;
    q1.state['irAmps'] = 6; // Muy por debajo de 20A / inrush -> debe disparar térmicamente por I²t

    const step1 = simulateStep(baseTpl, 100);
    expect(step1.motorStates[motor.id]?.inrushActive).toBe(true);
    expect(step1.motorStates[motor.id]?.currentA).toBeGreaterThan(80);

    let curr = step1.updatedNetlist;
    let trippedFault = false;
    for (let i = 0; i < 12; i++) {
      const res = simulateStep(curr, 100);
      curr = res.updatedNetlist;
      if (i >= 9 && res.motorStates[motor.id]?.rotation !== 'STOPPED') {
        expect(res.motorStates[motor.id]?.inrushActive).toBeFalsy();
      }
      if (res.faults.some((f) => f.includes('THERMAL_TRIP'))) {
        trippedFault = true;
        break;
      }
    }
    expect(trippedFault).toBe(true);
  });
});
