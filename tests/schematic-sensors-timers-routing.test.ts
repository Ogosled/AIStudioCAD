import { describe, it, expect } from 'vitest';
import type { Netlist } from '@cad/shared-schemas';
import { PanelConfigSchema } from '@cad/shared-schemas';
import { simulateStep, generatePanelLayout } from '@cad/simulation-engine';
import { toggleNodeInNetlist } from '../packages/app-client/src/store/cadHelpers';
import {
  buildInteractiveOrthoPreview,
  buildNetSummaries,
  computeSchematicWireRoutes,
  dragPolylineSegment,
  pointsToSvgPath,
  pointsToSvgPathWithCrossings,
  projectPointOntoPolyline,
} from '../packages/app-client/src/schematic/schematicWireRouter';
import { SWITCHGEAR_BRAND_LIST } from '../packages/app-client/src/panel/brandCatalog';
import { buildIramMaterialsTable } from '../packages/app-client/src/blueprint/iramBlueprintData';
import { circuit03StarDelta } from '../packages/app-client/src/templates/circuit03StarDelta';
import { circuit06SensorsTimers } from '../packages/app-client/src/templates/circuit06SensorsTimers';

describe('Sensores, Temporizadores ON/OFF, Contactos Auxiliares Vinculados y Ruteo Inteligente', () => {
  it('Sensores B1 y B2 independientes: activa solo los contactos auxiliares vinculados al sensor específico y soporta modo NC y Fin de Carrera doble', () => {
    const netlist: Netlist = {
      nodes: [
        { id: 'l1', tag: 'L1', category: 'power_source_ac', symbolId: 'power-line-l', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming' },
        { id: 'n1', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals' },
        { id: 'b1', tag: 'B1', category: 'limit_switch', symbolId: 'sensor-inductive', state: { type: 'NO', actuated: false, closed: false }, dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals' },
        { id: 'b2', tag: 'B2', category: 'limit_switch', symbolId: 'sensor-capacitive', state: { type: 'NC', actuated: false, closed: true }, dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals' },
        { id: 'fc1', tag: 'FC1', category: 'limit_switch', symbolId: 'limit-switch', state: { actuated: false, closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'bottom_terminals' },
        { id: 'b1_no', tag: 'B1', linkedTag: 'B1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'b1_nc', tag: 'B1', linkedTag: 'B1', category: 'auxiliary_relay', symbolId: 'aux-contact-nc', state: { type: 'NC', closed: true }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'b2_no', tag: 'B2', linkedTag: 'B2', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'h_b1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic' },
        { id: 'h_b2_nc', tag: 'H2', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic' },
        { id: 'h_fc_nc', tag: 'H3', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic' },
        { id: 'h_fc_no', tag: 'H4', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic' },
      ],
      wires: [
        { fromNode: 'l1', fromPin: 'L1', toNode: 'b1_no', toPin: '13' },
        { fromNode: 'b1_no', fromPin: '14', toNode: 'h_b1', toPin: 'X1' },
        { fromNode: 'h_b1', fromPin: 'X2', toNode: 'n1', toPin: 'N' },

        { fromNode: 'l1', fromPin: 'L1', toNode: 'b2', toPin: '13' },
        { fromNode: 'b2', fromPin: '14', toNode: 'h_b2_nc', toPin: 'X1' },
        { fromNode: 'h_b2_nc', fromPin: 'X2', toNode: 'n1', toPin: 'N' },

        { fromNode: 'l1', fromPin: 'L1', toNode: 'fc1', toPin: '21' },
        { fromNode: 'fc1', fromPin: '22', toNode: 'h_fc_nc', toPin: 'X1' },
        { fromNode: 'h_fc_nc', fromPin: 'X2', toNode: 'n1', toPin: 'N' },

        { fromNode: 'l1', fromPin: 'L1', toNode: 'fc1', toPin: '13' },
        { fromNode: 'fc1', fromPin: '14', toNode: 'h_fc_no', toPin: 'X1' },
        { fromNode: 'h_fc_no', fromPin: 'X2', toNode: 'n1', toPin: 'N' },
      ],
    };

    // Estado inicial en reposo
    const r0 = simulateStep(netlist, 50);
    expect(r0.updatedNetlist.nodes.find((n) => n.id === 'h_b1')?.state['lit']).toBe(false);
    expect(r0.updatedNetlist.nodes.find((n) => n.id === 'h_b2_nc')?.state['lit']).toBe(true);
    expect(r0.updatedNetlist.nodes.find((n) => n.id === 'h_fc_nc')?.state['lit']).toBe(true);
    expect(r0.updatedNetlist.nodes.find((n) => n.id === 'h_fc_no')?.state['lit']).toBe(false);
    expect(r0.updatedNetlist.nodes.find((n) => n.id === 'b2_no')?.state['closed']).toBe(false);

    // Activar solo B1 -> cambia b1_no (NA->cerrado), b1_nc (NC->abierto), H1 encendido, SIN afectar a B2 ni FC1
    const afterB1Nodes = toggleNodeInNetlist(r0.updatedNetlist.nodes, 'b1');
    const r1 = simulateStep({ ...r0.updatedNetlist, nodes: afterB1Nodes }, 50);
    expect(r1.updatedNetlist.nodes.find((n) => n.id === 'b1_no')?.state['closed']).toBe(true);
    expect(r1.updatedNetlist.nodes.find((n) => n.id === 'b1_nc')?.state['closed']).toBe(false);
    expect(r1.updatedNetlist.nodes.find((n) => n.id === 'b2_no')?.state['closed']).toBe(false);
    expect(r1.updatedNetlist.nodes.find((n) => n.id === 'h_b1')?.state['lit']).toBe(true);
    expect(r1.updatedNetlist.nodes.find((n) => n.id === 'h_fc_nc')?.state['lit']).toBe(true);

    // Activar FC1 -> abre 21-22 (apaga H3) y cierra 13-14 (enciende H4)
    const afterFcNodes = toggleNodeInNetlist(r1.updatedNetlist.nodes, 'fc1');
    const r2 = simulateStep({ ...r1.updatedNetlist, nodes: afterFcNodes }, 50);
    expect(r2.updatedNetlist.nodes.find((n) => n.id === 'h_fc_nc')?.state['lit']).toBe(false);
    expect(r2.updatedNetlist.nodes.find((n) => n.id === 'h_fc_no')?.state['lit']).toBe(true);
  });

  it('Temporizadores independientes KT1 (ON-Delay 2s) y KT2 (OFF-Delay 3s): cada uno opera exclusivamente sus contactos vinculados', () => {
    const netlist: Netlist = {
      nodes: [
        { id: 'l1', tag: 'L1', category: 'power_source_ac', symbolId: 'power-line-l', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming' },
        { id: 'n1', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals' },
        { id: 'sw1', tag: 'SA1', category: 'selector_switch', symbolId: 'selector-switch', state: { actuated: false, pressed: false, closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'sw2', tag: 'SA2', category: 'selector_switch', symbolId: 'selector-switch', state: { actuated: false, pressed: false, closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'kt1', tag: 'KT1', category: 'timer_on_delay', symbolId: 'coil-timer-on', state: { delaySec: 2, elapsedSec: 0, timing: false, done: false }, dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic' },
        { id: 'kt2', tag: 'KT2', category: 'timer_off_delay', symbolId: 'coil-timer-off', state: { delaySec: 3, elapsedSec: 0, timing: false, done: false }, dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic' },
        { id: 'kt1_c', tag: 'KT1', linkedTag: 'KT1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'kt2_c', tag: 'KT2', linkedTag: 'KT2', category: 'auxiliary_relay', symbolId: 'timer-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic' },
        { id: 'h1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic' },
        { id: 'h2', tag: 'H2', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic' },
      ],
      wires: [
        { fromNode: 'l1', fromPin: 'L1', toNode: 'sw1', toPin: '3' },
        { fromNode: 'sw1', fromPin: '4', toNode: 'kt1', toPin: 'A1' },
        { fromNode: 'kt1', fromPin: 'A2', toNode: 'n1', toPin: 'N' },

        { fromNode: 'l1', fromPin: 'L1', toNode: 'sw2', toPin: '3' },
        { fromNode: 'sw2', fromPin: '4', toNode: 'kt2', toPin: 'A1' },
        { fromNode: 'kt2', fromPin: 'A2', toNode: 'n1', toPin: 'N' },

        { fromNode: 'l1', fromPin: 'L1', toNode: 'kt1_c', toPin: '13' },
        { fromNode: 'kt1_c', fromPin: '14', toNode: 'h1', toPin: 'X1' },
        { fromNode: 'h1', fromPin: 'X2', toNode: 'n1', toPin: 'N' },

        { fromNode: 'l1', fromPin: 'L1', toNode: 'kt2_c', toPin: '67' },
        { fromNode: 'kt2_c', fromPin: '68', toNode: 'h2', toPin: 'X1' },
        { fromNode: 'h2', fromPin: 'X2', toNode: 'n1', toPin: 'N' },
      ],
    };

    // Cerrar SA1 (KT1 TON) y SA2 (KT2 TOF): KT2 cierra instantáneo, KT1 espera 2s
    let nl = { ...netlist, nodes: toggleNodeInNetlist(toggleNodeInNetlist(netlist.nodes, 'sw1'), 'sw2') };
    let sim = simulateStep(nl, 1000);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'kt1_c')?.state['closed']).toBe(false);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(false);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'kt2_c')?.state['closed']).toBe(true);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h2')?.state['lit']).toBe(true);

    // Transcurre +1.2s (total 2.2s >= 2s): cierra KT1 y enciende H1
    sim = simulateStep(sim.updatedNetlist, 1200);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'kt1_c')?.state['closed']).toBe(true);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(true);

    // Abrir SA2 (desenergiza KT2): empieza cuenta TOF 3s, H2 sigue encendido durante 1.5s
    nl = { ...sim.updatedNetlist, nodes: toggleNodeInNetlist(sim.updatedNetlist.nodes, 'sw2') };
    sim = simulateStep(nl, 1500);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'kt2')?.state['timing']).toBe(true);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h2')?.state['lit']).toBe(true);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(true);

    // Transcurren +2.0s (total 3.5s >= 3s): finaliza TOF KT2 y se apaga H2, sin afectar KT1/H1
    sim = simulateStep(sim.updatedNetlist, 2000);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'kt2')?.state['done']).toBe(false);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h2')?.state['lit']).toBe(false);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(true);
  });

  it('Ruteo Inteligente: evita superponer señales distintas, unifica barra común de Neutro N y permite editar H/V', () => {
    const tpl = circuit06SensorsTimers;
    const sim = simulateStep(tpl.netlist, 0);
    const routes = computeSchematicWireRoutes(tpl.netlist.nodes, tpl.netlist.wires, sim.wirePotentials);

    expect(routes.length).toBe(tpl.netlist.wires.length);
    for (const r of routes) {
      expect(r.points.length).toBeGreaterThanOrEqual(2);
      // Todos los tramos deben ser estrictamente ortogonales
      for (let i = 0; i < r.points.length - 1; i++) {
        const a = r.points[i];
        const b = r.points[i + 1];
        expect(Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1).toBe(true);
      }
    }

    // Los conductores hacia n_ctrl (Neutro N) comparten barra horizontal común para optimizar espacio
    const neutralWireIndices = tpl.netlist.wires
      .map((w, idx) => (w.toNode === 'n_ctrl' ? idx : -1))
      .filter((idx) => idx >= 0);
    const neutralBusYs = new Set(
      neutralWireIndices
        .map((idx) => routes[idx]?.points.find((_, pi, arr) => pi > 0 && pi < arr.length - 1)?.y)
        .filter((y): y is number => y !== undefined)
    );
    expect(Array.from(neutralBusYs)).toHaveLength(1);

    // En Estrella-Triángulo las derivaciones de fases L1/L2/L3 (qm1 -> km3) NO se superponen en una sola línea Y
    const sdSim = simulateStep(circuit03StarDelta.netlist, 0);
    const sdRoutes = computeSchematicWireRoutes(circuit03StarDelta.netlist.nodes, circuit03StarDelta.netlist.wires, sdSim.wirePotentials);
    const qmToKm3Ys = circuit03StarDelta.netlist.wires
      .map((w, idx) => (w.fromNode === 'qm1' && w.toNode === 'km3' ? sdRoutes[idx]?.points[1]?.y : undefined))
      .filter((y): y is number => y !== undefined);
    expect(new Set(qmToKm3Ys).size).toBe(3);

    // Edición manual Horizontal y Vertical mediante dragPolylineSegment
    const samplePts = [
      { x: 100, y: 100 },
      { x: 100, y: 150 },
      { x: 240, y: 150 },
      { x: 240, y: 210 },
    ];
    const draggedVert = dragPolylineSegment(samplePts, 1, 0, -30);
    expect(draggedVert[1].y).toBe(120);
    expect(draggedVert[2].y).toBe(120);
    const draggedHoriz = dragPolylineSegment(draggedVert, 0, 20, 0);
    expect(pointsToSvgPath(draggedHoriz).startsWith('M 100 100')).toBe(true);
    expect(draggedHoriz[draggedHoriz.length - 1]).toEqual({ x: 240, y: 210 });
  });

  it('Plantilla 6 (Sensores B1/SL1 y Temporizadores KT1/KT2): secuencia completa y Tablero 2D válido', () => {
    const sim0 = simulateStep(circuit06SensorsTimers.netlist, 100);
    expect(sim0.hasShortCircuit).toBe(false);

    // Pulsar S1 -> enclava KA1, enciende piloto H3 (porque B1 NC en reposo conduce)
    let nl = {
      ...sim0.updatedNetlist,
      nodes: sim0.updatedNetlist.nodes.map((n) => (n.id === 's1' ? { ...n, state: { ...n.state, pressed: true, closed: true } } : n)),
    };
    let sim = simulateStep(nl, 50);
    nl = {
      ...sim.updatedNetlist,
      nodes: sim.updatedNetlist.nodes.map((n) => (n.id === 's1' ? { ...n, state: { ...n.state, pressed: false, closed: false } } : n)),
    };
    sim = simulateStep(nl, 50);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'ka1_coil')?.state['energized']).toBe(true);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h3')?.state['lit']).toBe(true);

    // Activar sensor B1 -> abre b1_aux_nc (apaga H3) y comienza TON KT1 (3s)
    sim = simulateStep({ ...sim.updatedNetlist, nodes: toggleNodeInNetlist(sim.updatedNetlist.nodes, 'b1') }, 1000);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h3')?.state['lit']).toBe(false);
    expect(sim.motorStates['m1']?.rotation).toBe('STOPPED');

    // +2.5s adicionales (3.5s >= 3s) -> dispara KT1, enclava KM1, gira Motor M1
    sim = simulateStep(sim.updatedNetlist, 2500);
    expect(sim.motorStates['m1']?.rotation).toBe('CW');
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(true);

    // Activar boya SL1 -> cierra sl1_aux_no -> dispara KT2 TOF (H2 ON instantáneo)
    sim = simulateStep({ ...sim.updatedNetlist, nodes: toggleNodeInNetlist(sim.updatedNetlist.nodes, 'sl1') }, 100);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h2')?.state['lit']).toBe(true);

    // Tablero 2D sin errores
    const layout = generatePanelLayout(circuit06SensorsTimers.netlist.nodes, {}, circuit06SensorsTimers.netlist.wires);
    expect(layout.dinRails.length).toBeGreaterThanOrEqual(4);
  });

  it('Empalmes conductor-a-conductor (tapPoint/fromTapPoint) y marcas comerciales de aparamenta', () => {
    const hostPoly = [
      { x: 570, y: 550 },
      { x: 910, y: 550 },
    ];
    const proj = projectPointOntoPolyline(hostPoly, { x: 753, y: 547 });
    expect(proj?.point).toEqual({ x: 750, y: 550 });

    // Primero ruteamos el circuito base de 1 piloto para obtener los tramos anfitriones exactos
    const baseNetlist: Netlist = {
      nodes: [
        { id: 'l1', tag: 'L1', category: 'power_source_ac', symbolId: 'power-line-l', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 540, y: 20 },
        { id: 'n1', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', x: 540, y: 550 },
        { id: 'h1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', x: 880, y: 450 },
        { id: 'h2', tag: 'H2', category: 'pilot_light', symbolId: 'pilot-light', state: { lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', x: 720, y: 450 },
      ],
      wires: [
        { fromNode: 'l1', fromPin: 'L1', toNode: 'h1', toPin: 'X1' },
        { fromNode: 'h1', fromPin: 'X2', toNode: 'n1', toPin: 'N' },
      ],
    };
    const baseRoutes = computeSchematicWireRoutes(baseNetlist.nodes, baseNetlist.wires);
    const l1Tap = projectPointOntoPolyline(baseRoutes[0].points, { x: 750, y: 260 })!.point;
    const n1Tap = projectPointOntoPolyline(baseRoutes[1].points, { x: 750, y: 530 })!.point;

    const tapNetlist: Netlist = {
      ...baseNetlist,
      wires: [
        { fromNode: 'l1', fromPin: 'L1', toNode: 'h1', toPin: 'X1' },
        { fromNode: 'l1', fromPin: 'L1', toNode: 'h2', toPin: 'X1', fromTapPoint: l1Tap },
        { fromNode: 'h1', fromPin: 'X2', toNode: 'n1', toPin: 'N' },
        { fromNode: 'h2', fromPin: 'X2', toNode: 'n1', toPin: 'N', tapPoint: n1Tap },
      ],
    };

    const sim = simulateStep(tapNetlist, 50);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h1')?.state['lit']).toBe(true);
    expect(sim.updatedNetlist.nodes.find((n) => n.id === 'h2')?.state['lit']).toBe(true);

    const routes = computeSchematicWireRoutes(tapNetlist.nodes, tapNetlist.wires, sim.wirePotentials);
    // H2:X1 parte exactamente desde l1Tap en el tramo horizontal superior con punto negro de empalme
    expect(routes[1].points[0]).toEqual(l1Tap);
    expect(routes[1].junctionPoints).toContainEqual(l1Tap);
    // H2:X2 (x=750, y=510) conecta exactamente perpendicular a n1Tap en el conductor de Neutro con punto negro de empalme
    expect(routes[3].points[0]).toEqual({ x: 750, y: 510 });
    expect(routes[3].points[routes[3].points.length - 1]).toEqual(n1Tap);
    expect(routes[3].junctionPoints).toContainEqual(n1Tap);

    // Validación de 5 marcas comerciales (Schneider, ABB, Siemens, WEG, CHINT) en PanelConfig y BOM IRAM
    expect(SWITCHGEAR_BRAND_LIST.length).toBe(5);
    const abbCfg = PanelConfigSchema.parse({ brand: 'abb' });
    expect(abbCfg.brand).toBe('abb');
    const lay = generatePanelLayout(circuit06SensorsTimers.netlist.nodes, abbCfg, circuit06SensorsTimers.netlist.wires);
    const matsAbb = buildIramMaterialsTable(circuit06SensorsTimers.netlist, lay, 'direct_230v', 'abb');
    expect(matsAbb.some((m) => m.brandModel.includes('ABB'))).toBe(true);
  });

  it('Trazabilidad estilo CADe_SIMU: arcos de salto en cruces, numeración equipotencial IEC, resúmenes de red y trazado ortogonal paso a paso', () => {
    const tpl = circuit03StarDelta;
    const sim = simulateStep(tpl.netlist, 0);
    const routes = computeSchematicWireRoutes(tpl.netlist.nodes, tpl.netlist.wires, sim.wirePotentials);

    // 1. Todas las rutas tienen etiqueta equipotencial (L1/L2/L3/N/PE o número correlativo) y posición de etiqueta finita
    for (const r of routes) {
      expect(r.netLabel.length).toBeGreaterThan(0);
      expect(Number.isFinite(r.labelPoint.x)).toBe(true);
      expect(Number.isFinite(r.labelPoint.y)).toBe(true);
    }
    const labels = new Set(routes.map((r) => r.netLabel));
    expect(labels.has('L1')).toBe(true);
    expect(labels.has('L2')).toBe(true);
    expect(labels.has('L3')).toBe(true);
    expect(labels.has('N')).toBe(true);

    // 2. Resúmenes de red para modo Rayos X incluyen endpoints reales (Tag:Pin) y texto legible
    const summaries = buildNetSummaries(tpl.netlist.nodes, tpl.netlist.wires, routes, sim.wirePotentials);
    expect(summaries.size).toBeGreaterThanOrEqual(4);
    for (const sum of summaries.values()) {
      expect(sum.endpoints.length).toBeGreaterThanOrEqual(2);
      expect(sum.summaryText).toContain(':');
    }

    // 3. Saltos de cruce (jump-overs): dos cables manuales perpendiculares de distinta red generan arco SVG 'A'
    const crossNetlist: Netlist = {
      nodes: [
        { id: 'a', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: {}, dinWidthMm: 22, powerLossW: 0, thermalZone: 'control_logic', x: 100, y: 100 },
        { id: 'b', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: {}, dinWidthMm: 22, powerLossW: 0, thermalZone: 'control_logic', x: 300, y: 100 },
        { id: 'c', tag: 'S2', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: {}, dinWidthMm: 22, powerLossW: 0, thermalZone: 'control_logic', x: 200, y: 20 },
        { id: 'd', tag: 'H2', category: 'pilot_light', symbolId: 'pilot-light', state: {}, dinWidthMm: 22, powerLossW: 0, thermalZone: 'control_logic', x: 200, y: 220 },
      ],
      wires: [
        {
          fromNode: 'a',
          fromPin: '14',
          toNode: 'b',
          toPin: 'X1',
          waypoints: [
            { x: 130, y: 160 },
            { x: 130, y: 150 },
            { x: 330, y: 150 },
            { x: 330, y: 100 },
          ],
        },
        {
          fromNode: 'c',
          fromPin: '14',
          toNode: 'd',
          toPin: 'X1',
          waypoints: [
            { x: 230, y: 80 },
            { x: 230, y: 220 },
          ],
        },
      ],
    };
    const crossRoutes = computeSchematicWireRoutes(crossNetlist.nodes, crossNetlist.wires);
    expect(crossRoutes[0].crossingPoints.length).toBe(1);
    expect(crossRoutes[0].crossingPoints[0]).toEqual({ x: 230, y: 150 });
    expect(crossRoutes[1].crossingPoints.length).toBe(0); // El salto se dibuja solo en el horizontal

    const arcPath = pointsToSvgPathWithCrossings(crossRoutes[0].points, crossRoutes[0].crossingPoints, 4.5);
    expect(arcPath).toContain('A 4.5 4.5 0 0 1');

    // Caso límite: sin cruces, pointsToSvgPathWithCrossings coincide exactamente con pointsToSvgPath
    expect(pointsToSvgPathWithCrossings(crossRoutes[1].points, [], 4.5)).toBe(pointsToSvgPath(crossRoutes[1].points));

    // 4. Dibujo ortogonal paso a paso (CADe_SIMU): garantiza ángulos estrictos de 90° en todos los tramos
    const stepPts = buildInteractiveOrthoPreview(
      { x: 100, y: 100 },
      [
        { x: 100, y: 180 },
        { x: 260, y: 180 },
      ],
      { x: 260, y: 250 }
    );
    expect(stepPts.length).toBe(4);
    for (let i = 0; i < stepPts.length - 1; i++) {
      const a = stepPts[i];
      const b = stepPts[i + 1];
      expect(Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1).toBe(true);
    }
    // Caso límite: cursor nulo o colineal no rompe la polilínea
    const singlePts = buildInteractiveOrthoPreview({ x: 50, y: 50 }, [], { x: 50, y: 120 });
    expect(singlePts).toEqual([{ x: 50, y: 50 }, { x: 50, y: 120 }]);
  });
});
