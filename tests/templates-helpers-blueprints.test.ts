import { describe, it, expect } from 'vitest';
import { NetlistSchema, type Netlist } from '@cad/shared-schemas';
import { getSymbolById } from '@cad/symbol-assets';
import { generatePanelLayout, simulateStep } from '@cad/simulation-engine';
import { BUILTIN_CIRCUITS } from '../packages/app-client/src/templates/builtin-circuits';
import {
  buildBus3Wires,
  createComponentFromSymbol,
  getNextCorrelativeTag,
  isMomentaryPushbutton,
  resetNetlistSimulationState,
  setNodeMomentaryState,
  toggleNodeActionState,
  toggleNodeInNetlist,
} from '../packages/app-client/src/store/cadHelpers';
import {
  BUILTIN_MACROS,
  instantiateMacro,
} from '../packages/app-client/src/macros/macroLibrary';
import {
  computeCrossReferences,
  getSchematicGridCoord,
} from '../packages/app-client/src/schematic/crossReferences';
import { computeSchematicWireRoutes } from '../packages/app-client/src/schematic/schematicWireRouter';
import {
  buildIramMaterialsTable,
  buildIramTerminalAndWireSummary,
  createDefaultIramMetadata,
  resolveWireColorStroke,
} from '../packages/app-client/src/blueprint/iramBlueprintData';
import { buildPanelGeometry, computeAutoDuct } from '../packages/app-client/src/panel/panelGeometry';
import { routePanelWiresWithStats } from '../packages/app-client/src/panel/panelWireRouter';
import {
  generatePanelDxf,
  generateSchematicDxf,
} from '../packages/app-client/src/blueprint/dxfExporter';

describe('Plantillas, Helpers de Esquema, Macros, Referencias Cruzadas y Exportadores DXF/IRAM', () => {
  it('BUILTIN_CIRCUITS (lienzo blanco + 7 circuitos): válidas bajo NetlistSchema, IDs únicos y cables consistentes', () => {
    expect(BUILTIN_CIRCUITS).toHaveLength(8);
    expect(BUILTIN_CIRCUITS[0].id).toBe('00-lienzo-blanco');
    for (const tpl of BUILTIN_CIRCUITS) {
      expect(NetlistSchema.safeParse(tpl.netlist).success).toBe(true);
      const nodeIds = new Set(tpl.netlist.nodes.map((n) => n.id));
      expect(nodeIds.size).toBe(tpl.netlist.nodes.length);

      for (const w of tpl.netlist.wires) {
        const validFrom = nodeIds.has(w.fromNode) || Boolean(w.fromTapPoint);
        const validTo = nodeIds.has(w.toNode) || Boolean(w.tapPoint);
        expect(validFrom).toBe(true);
        expect(validTo).toBe(true);
      }
    }
  });

  it('cadHelpers: tags correlativos, creación en grilla 10px, toggles, bus 3F y reset', () => {
    const qmSym = getSymbolById('motor-breaker-qm')!;
    const kmSym = getSymbolById('contactor-3p')!;
    const coilSym = getSymbolById('coil-a1-a2')!;
    const s1Sym = getSymbolById('pushbutton-no')!;
    const plcSym = getSymbolById('plc-mini-relay')!;
    const mSym = getSymbolById('motor-3ph-3t')!;

    const q1 = createComponentFromSymbol([], qmSym, { x: 103, y: 87 });
    expect(q1.tag).toBe('Q1');
    expect(q1.x).toBe(100);
    expect(q1.y).toBe(90);
    expect(q1.state['closed']).toBe(true);

    const km1 = createComponentFromSymbol([q1], kmSym, { x: 100, y: 200 });
    expect(km1.tag).toBe('KM1');
    const coilMeta = getNextCorrelativeTag([q1, km1], coilSym);
    expect(coilMeta).toEqual({ tag: 'KM1', linkedTag: 'KM1' });

    const plc = createComponentFromSymbol([q1, km1], plcSym);
    expect(plc.tag).toBe('PLC1');
    expect(Array.isArray(plc.state['ladderRungs'])).toBe(true);

    const s1 = createComponentFromSymbol([], s1Sym);
    expect(isMomentaryPushbutton(s1.category)).toBe(true);
    const pressedS1 = setNodeMomentaryState(s1, true);
    expect(pressedS1.state['closed']).toBe(true);
    // Momentáneo y bobina no se togglean con clic fijo
    expect(toggleNodeActionState(pressedS1)).toBe(pressedS1);
    expect(toggleNodeActionState(km1)).toBe(km1);

    const toggledQ1 = toggleNodeActionState(q1);
    expect(toggledQ1.state['closed']).toBe(false);

    // Térmico propagado en netlist
    const fPower = createComponentFromSymbol([], getSymbolById('thermal-relay')!);
    const fNc = createComponentFromSymbol([fPower], getSymbolById('thermal-contact-nc')!);
    const trippedList = toggleNodeInNetlist([fPower, fNc], fPower.id);
    expect(trippedList[0].state['tripped']).toBe(true);
    expect(trippedList[1].state['tripped']).toBe(true);

    // Bus 3 fases automático y fallback
    const m1 = createComponentFromSymbol([km1], mSym);
    const bus = buildBus3Wires(km1, m1, { fromNode: 'a', fromPin: '1', toNode: 'b', toPin: '1' });
    expect(bus).toHaveLength(3);
    expect(buildBus3Wires(undefined, m1, bus[0])).toHaveLength(1);

    const resetNet = resetNetlistSimulationState({
      nodes: [pressedS1, { ...km1, state: { ...km1.state, energized: true } }, plc],
      wires: [],
    });
    expect(resetNet.nodes[0].state['pressed']).toBe(false);
    expect(resetNet.nodes[1].state['energized']).toBe(false);
  });

  it('macroLibrary y crossReferences: instanciación sin colisión de tags y coordenadas hoja/celda', () => {
    expect(BUILTIN_MACROS.length).toBeGreaterThanOrEqual(2);
    const direct = BUILTIN_CIRCUITS[1].netlist;
    const mac = instantiateMacro(BUILTIN_MACROS[0], direct.nodes, 'sheet-2', { x: 100, y: 120 });
    expect(mac.nodes.length).toBe(BUILTIN_MACROS[0].nodes.length);
    const macIds = new Set(mac.nodes.map((n) => n.id));
    expect(macIds.size).toBe(mac.nodes.length);
    for (const w of mac.wires) {
      expect(macIds.has(w.fromNode)).toBe(true);
      expect(macIds.has(w.toNode)).toBe(true);
    }

    expect(getSchematicGridCoord(150, 100, 2)).toMatch(/^2\/[A-H][1-7]$/);
    const refs = computeCrossReferences(direct);
    expect(refs.size).toBeGreaterThan(0);
  });

  it('iramBlueprintData y dxfExporter: tablas de materiales, borneras y DXF AC1009 (con y sin nodos)', () => {
    const meta = createDefaultIramMetadata('Proyecto Test', '1 / 2');
    expect(meta.projectTitle).toBe('PROYECTO TEST');

    const direct = BUILTIN_CIRCUITS[1].netlist;
    const layout = generatePanelLayout(direct.nodes, { brand: 'weg', cabinetPreset: 'standard_600x800' }, direct.wires);
    const bom = buildIramMaterialsTable(direct, layout, 'trafo_24v', 'weg');
    expect(bom.length).toBeGreaterThan(0);

    const sim = simulateStep(direct, 100);
    const wireSummary = buildIramTerminalAndWireSummary(direct, sim.wirePotentials);
    expect(wireSummary.wires.length).toBe(direct.wires.length);
    expect(wireSummary.x1.length).toBeGreaterThan(0);
    expect(resolveWireColorStroke({ fromPin: 'PE', toPin: 'PE' }, 'PE')).toBe('#15803d');
    expect(resolveWireColorStroke({ fromPin: 'N', toPin: 'A2' }, 'N')).toBe('#0369a1');

    const routes = computeSchematicWireRoutes(direct.nodes, direct.wires, sim.wirePotentials);
    const refs = computeCrossReferences(direct);
    const schDxf = generateSchematicDxf(direct, routes, refs, sim.wirePotentials, 'ESQUEMA TEST');
    expect(schDxf).toContain('AC1009');
    expect(schDxf).toContain('ENTITIES');
    expect(schDxf.trim().endsWith('EOF')).toBe(true);

    const cfg = computeAutoDuct(direct, layout.dinRails.length);
    const geo = buildPanelGeometry(layout, direct, cfg);
    const { wires } = routePanelWiresWithStats(geo, direct, sim.wirePotentials);
    const panelDxf = generatePanelDxf(geo, wires, layout, 'weg');
    expect(panelDxf).toContain('AC1009');
    expect(panelDxf).toContain('RIELES_DIN');
    expect(panelDxf.trim().endsWith('EOF')).toBe(true);

    // Esquema vacío genera DXF estructural válido
    const emptyNet: Netlist = { nodes: [], wires: [] };
    const emptyDxf = generateSchematicDxf(emptyNet, [], new Map());
    expect(emptyDxf.trim().endsWith('EOF')).toBe(true);
  });
});
