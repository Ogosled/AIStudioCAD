import { describe, it, expect } from 'vitest';
import type { Netlist } from '@cad/shared-schemas';
import { simulateStep, generatePanelLayout } from '@cad/simulation-engine';
import { setNodeMomentaryState, toggleNodeInNetlist } from '../packages/app-client/src/store/cadHelpers';
import { circuit07PlcLadder } from '../packages/app-client/src/templates/circuit07PlcLadder';
import { circuit01Direct } from '../packages/app-client/src/templates/circuit01Direct';
import { calculateCircuitAea, auditActiveNetlistAea, auditLightingRoomsAea } from '../packages/app-client/src/sizing/aea90364Engine';
import { computeCrossReferences } from '../packages/app-client/src/schematic/crossReferences';
import { computeSchematicWireRoutes } from '../packages/app-client/src/schematic/schematicWireRouter';
import { generateSchematicDxf, generatePanelDxf } from '../packages/app-client/src/blueprint/dxfExporter';
import { buildPanelGeometry, computeAutoDuct } from '../packages/app-client/src/panel/panelGeometry';
import { routePanelWiresWithStats } from '../packages/app-client/src/panel/panelWireRouter';
import { BUILTIN_MACROS, instantiateMacro } from '../packages/app-client/src/macros/macroLibrary';
import {
  autoPlaceLuminairesForRoom,
  autoPlaceAllRooms,
  buildLightingPanelNetlist,
  buildRoomPolygon,
  computePhotometricGrid,
  getObstacleWorldBox,
  isPointBlockedByObstacle,
  polygonArea,
  raySegmentIntersectsAabb,
} from '../packages/app-client/src/lighting/lightingEngine';
import { createDefaultRooms, PLACEMENT_METHOD_META, type LightingRoom } from '../packages/app-client/src/lighting/lightingTypes';

describe('Suite Integral: PLC Ladder, AEA 90364, DXF, Ref. Cruzadas, Macros, Multi-Hoja y Luminotecnia 3D', () => {
  it('PLC / Relé Programable (Plantilla 7): auto-retención Q1 -> KM1/M1, TON T1 -> Q2 -> H1 y sensor B1 -> Q3 -> H2 + Tablero 2D', () => {
    let sim = simulateStep(circuit07PlcLadder.netlist, 100);
    expect(sim.hasShortCircuit).toBe(false);
    const plc0 = sim.updatedNetlist.nodes.find((n) => n.id === 'plc1');
    expect(plc0?.state['powered']).toBe(true);
    expect((plc0?.state['inputs'] as Record<string, boolean>)?.I2).toBe(true); // S0 NC en reposo mantiene I2 ON
    expect(sim.motorStates['m1']?.rotation).toBe('STOPPED');

    // Pulsar S1 (I1=true) -> activa Q1 -> cierra KM1 -> arranca Motor M1
    let nl: Netlist = {
      ...sim.updatedNetlist,
      nodes: sim.updatedNetlist.nodes.map((n) => (n.id === 's1' ? setNodeMomentaryState(n, true) : n)),
    };
    sim = simulateStep(nl, 100);
    // Soltar S1 -> retención Q1 mantiene M1 en marcha
    nl = {
      ...sim.updatedNetlist,
      nodes: sim.updatedNetlist.nodes.map((n) => (n.id === 's1' ? setNodeMomentaryState(n, false) : n)),
    };
    sim = simulateStep(nl, 100);
    expect((sim.updatedNetlist.nodes.find((n) => n.id === 'plc1')?.state['outputs'] as Record<string, boolean>)?.Q1).toBe(true);
    expect(sim.motorStates['m1']?.rotation).toBe('CW');

    // Avanzar +2.1s -> T1 cumple preset 2s -> activa Q2 -> enciende H1
    sim = simulateStep(sim.updatedNetlist, 2100);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(true);

    // Activar sensor B1 -> I3=true -> Q3=true -> enciende H2
    nl = { ...sim.updatedNetlist, nodes: toggleNodeInNetlist(sim.updatedNetlist.nodes, 'b1') };
    sim = simulateStep(nl, 100);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h2')?.state['lit']).toBe(true);

    // Pulsar S0 (NC abre -> I2=false) -> cae retención Q1 -> detiene Motor M1
    nl = { ...sim.updatedNetlist, nodes: sim.updatedNetlist.nodes.map((n) => (n.id === 's0' ? setNodeMomentaryState(n, true) : n)) };
    sim = simulateStep(nl, 100);
    expect(sim.motorStates['m1']?.rotation).toBe('STOPPED');

    // Tablero 2D incluye PLC1 sin desbordes
    const layout = generatePanelLayout(circuit07PlcLadder.netlist.nodes, {}, circuit07PlcLadder.netlist.wires);
    expect(layout.dinRails.some((r) => r.mountedComponents.some((m) => m.category === 'plc_module'))).toBe(true);
  });

  it('Cálculo Eléctrico AEA 90364 y Auditoría de Netlist Activo', () => {
    const res = calculateCircuitAea({
      phases: '3F',
      powerKw: 11,
      voltageV: 380,
      cosPhi: 0.85,
      efficiency: 0.9,
      lengthM: 60,
      material: 'Cu',
      insulation: 'PVC_70',
      method: 'B1',
      ambientTempC: 40,
      groupingCircuits: 2,
      trafoKva: 315,
      circuitKind: 'motor',
      breakerCurve: 'D',
    });
    expect(res.ibAmps).toBeGreaterThan(18);
    expect(res.sectionMm2).toBeGreaterThanOrEqual(4);
    expect(res.deltaVPercent).toBeLessThanOrEqual(5.0);
    expect(res.overallOk).toBe(true);

    const audit = auditActiveNetlistAea(circuit01Direct.netlist, 25);
    expect(audit.some((a) => a.tag === 'M1' && a.status === 'OK')).toBe(true);
    expect(audit.some((a) => a.tag === 'MANDO')).toBe(true);
  });

  it('Referencias Cruzadas Multi-Hoja, Exportación AutoCAD DXF y Macros Reutilizables', () => {
    const multiSheetNetlist: Netlist = {
      ...structuredClone(circuit01Direct.netlist),
      sheets: [
        { id: 'sheet-1', name: 'Fuerza' },
        { id: 'sheet-2', name: 'Mando' },
      ],
      nodes: circuit01Direct.netlist.nodes.map((n) =>
        n.id === 'km1_coil' || n.id === 'km1_aux' ? { ...n, sheetId: 'sheet-2' } : { ...n, sheetId: 'sheet-1' }
      ),
    };
    const refs = computeCrossReferences(multiSheetNetlist);
    const coilRefs = refs.get('km1_coil') || [];
    expect(coilRefs.some((r) => r.sheetIndex === 1 && r.role === '3P')).toBe(true);
    expect(coilRefs.some((r) => r.sheetIndex === 2 && r.role === 'NA')).toBe(true);

    const routes = computeSchematicWireRoutes(multiSheetNetlist.nodes, multiSheetNetlist.wires);
    const schDxf = generateSchematicDxf(multiSheetNetlist, routes, refs);
    expect(schDxf).toContain('AC1009');
    expect(schDxf).toContain('LAYER');
    expect(schDxf.trim().endsWith('EOF')).toBe(true);

    const layout = generatePanelLayout(circuit01Direct.netlist.nodes, {}, circuit01Direct.netlist.wires);
    const geo = buildPanelGeometry(layout, circuit01Direct.netlist, computeAutoDuct(circuit01Direct.netlist, layout.dinRails.length));
    const { wires: pWires } = routePanelWiresWithStats(geo, circuit01Direct.netlist, {});
    const panDxf = generatePanelDxf(geo, pWires, layout, 'siemens');
    expect(panDxf).toContain('APARAMENTA');
    expect(panDxf).toContain('SIEMENS');

    const mac = BUILTIN_MACROS[0];
    const inst = instantiateMacro(mac, circuit01Direct.netlist.nodes, 'sheet-2', { x: 200, y: 120 });
    expect(inst.nodes.length).toBe(mac.nodes.length);
    expect(inst.nodes.every((n) => n.sheetId === 'sheet-2')).toBe(true);
    // Tags no colisionan con Q1/KM1 existentes
    expect(inst.nodes.some((n) => n.tag === 'KM2')).toBe(true);
  });

  it('Luminotecnia 3D: Recintos Rect/L/U, 5 Métodos Automáticos, Solucionador Fotométrico y Tablero CAD Exportado', () => {
    const rooms = createDefaultRooms();
    // Verificar polígono L y U con áreas inferiores al rectángulo envolvente
    const lRoom = rooms[1];
    expect(lRoom.shape).toBe('l_shape');
    const lPoly = buildRoomPolygon(lRoom);
    expect(lPoly.length).toBe(6);
    expect(polygonArea(lPoly)).toBeLessThan(lRoom.lengthM * lRoom.widthM);

    const uRoom = { ...rooms[0], id: 'room-u', shape: 'u_shape' as const };
    const uPoly = buildRoomPolygon(uRoom);
    expect(uPoly.length).toBe(8);
    expect(polygonArea(uPoly)).toBeLessThan(uRoom.lengthM * uRoom.widthM);

    // Todos los 5 métodos ubican al menos 1 luminaria válida dentro del recinto L
    for (const m of PLACEMENT_METHOD_META) {
      const placed = autoPlaceLuminairesForRoom({ ...lRoom, method: m.id });
      expect(placed.length).toBeGreaterThanOrEqual(2);
    }

    // Malla fotométrica 3D completa + exportación directa a Netlist & Tablero 2D
    const allLums = autoPlaceAllRooms(rooms);
    const summary = computePhotometricGrid(rooms, allLums);
    expect(summary.totalLuminaires).toBe(allLums.length);
    expect(summary.rooms.length).toBe(2);
    expect(summary.rooms[0].eAvg).toBeGreaterThan(150);
    expect(summary.cells.length).toBeGreaterThan(20);

    const netlist = buildLightingPanelNetlist(rooms, allLums);
    const sim = simulateStep(netlist, 50);
    expect(sim.hasShortCircuit).toBe(false);
    const lay = generatePanelLayout(netlist.nodes, {}, netlist.wires);
    expect(lay.dinRails.length).toBeGreaterThanOrEqual(2);
  });

  it('Luminotecnia 3D: Obstáculos bloquean luminarias, proyectan sombras fotométricas y Auditoría AEA de Iluminación', () => {
    const baseRoom: LightingRoom = {
      ...createDefaultRooms()[0],
      id: 'room-obs-test',
      originX: 0,
      originY: 0,
      lengthM: 8,
      widthM: 6,
      heightM: 4,
      workPlaneM: 0.85,
      method: 'lumen_grid',
      obstacles: [],
    };

    const clearLums = autoPlaceLuminairesForRoom(baseRoom);
    const clearSummary = computePhotometricGrid([baseRoom], clearLums);

    // Agregar columna central que bloquea luminarias y estantería alta que proyecta sombra
    const obsRoom: LightingRoom = {
      ...baseRoom,
      obstacles: [
        {
          id: 'obs-col',
          name: 'Columna Central',
          kind: 'column',
          x: 3.4,
          y: 2.4,
          lengthX: 1.2,
          widthY: 1.2,
          baseZ: 0,
          heightZ: 4,
          blocksLuminaire: true,
          castsShadow: true,
        },
        {
          id: 'obs-rack',
          name: 'Rack Alto',
          kind: 'shelf',
          x: 1.0,
          y: 1.0,
          lengthX: 4.0,
          widthY: 0.9,
          baseZ: 0,
          heightZ: 2.8,
          blocksLuminaire: false,
          castsShadow: true,
        },
      ],
    };

    const obsLums = autoPlaceLuminairesForRoom(obsRoom);
    expect(obsLums.length).toBeGreaterThanOrEqual(1);
    for (const lum of obsLums) {
      expect(isPointBlockedByObstacle({ x: lum.x, y: lum.y }, lum.z, obsRoom)).toBe(false);
    }

    // Ray-casting 3D detecta intersección con la caja de la estantería
    const rackBox = getObstacleWorldBox(obsRoom, obsRoom.obstacles![1]);
    expect(raySegmentIntersectsAabb(3.0, 0.2, 3.8, 3.0, 2.5, 0.85, rackBox)).toBe(true);
    expect(raySegmentIntersectsAabb(3.0, 5.2, 3.8, 3.0, 4.5, 0.85, rackBox)).toBe(false);

    // Las sombras reducen la iluminancia mínima / media y registran celdas sombreadas
    const obsSummary = computePhotometricGrid([obsRoom], obsLums);
    expect(obsSummary.rooms[0].obstacleCount).toBe(2);
    expect(obsSummary.rooms[0].shadowedPercent).toBeGreaterThan(0);
    expect(obsSummary.rooms[0].eMin).toBeLessThan(clearSummary.rooms[0].eMin);

    // Auditoría AEA 90364 contextual para los circuitos de iluminación + alimentador general
    const defaultRooms = createDefaultRooms();
    const defaultLums = autoPlaceAllRooms(defaultRooms);
    const audits = auditLightingRoomsAea(defaultRooms, defaultLums, 25);
    expect(audits.some((a) => a.tag === 'C1' && a.deltaVPercent <= 3)).toBe(true);
    expect(audits.some((a) => a.tag === 'C2' && a.sectionMm2 >= 1.5)).toBe(true);
    expect(audits.some((a) => a.tag === 'ALIM' && a.protectionTag.includes('Q0') && a.sectionMm2 >= 2.5 && a.status === 'OK')).toBe(true);
  });
});
