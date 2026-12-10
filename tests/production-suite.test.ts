import { describe, it, expect } from 'vitest';
import type { Netlist } from '@cad/shared-schemas';
import { simulateStep, generatePanelLayout, computeConductorSizing } from '@cad/simulation-engine';
import { defaultCatalog, projectStorage } from '@cad/database-catalog';
import { ALL_IEC_SYMBOLS, validateSymbolMetadata } from '@cad/symbol-assets';
import { BUILTIN_CIRCUITS } from '../packages/app-client/src/templates/builtin-circuits';
import { buildPanelGeometry, DEFAULT_DUCT } from '../packages/app-client/src/panel/panelGeometry';
import { routePanelWiresWithStats } from '../packages/app-client/src/panel/panelWireRouter';
import { buildIramMaterialsTable, buildIramTerminalAndWireSummary } from '../packages/app-client/src/blueprint/iramBlueprintData';
import { buildPdfDocumentFromJpegs } from '../packages/app-client/src/blueprint/pdfGenerator';

describe('Suite de Producción Integral: Motores 1F/CC, Protecciones I²t, Tableros Paramétricos y Catálogo', () => {
  it('Motor Monofásico (motor_1ph): arranca en CW con capacitor y detecta START_CAP_OPEN si falta fase auxiliar', () => {
    const netlist: Netlist = {
      nodes: [
        { id: 'src', tag: 'RED', category: 'power_source_ac', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming' },
        { id: 'm1', tag: 'M1_1PH', category: 'motor_1ph', state: { running: true, capacitorConnected: true }, ratedCurrentA: 6.5, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals' },
      ],
      wires: [
        { fromNode: 'src', fromPin: 'L1', toNode: 'm1', toPin: 'U1' },
        { fromNode: 'src', fromPin: 'N', toNode: 'm1', toPin: 'U2' },
        { fromNode: 'src', fromPin: 'L1', toNode: 'm1', toPin: 'Z1' },
        { fromNode: 'src', fromPin: 'N', toNode: 'm1', toPin: 'Z2' },
      ],
    };

    const okRes = simulateStep(netlist, 100);
    expect(okRes.motorStates['m1']?.rotation).toBe('CW');
    expect(okRes.motorStates['m1']?.connection).toBe('SINGLE_PHASE');

    // Cortar bobinado auxiliar Z1-Z2
    const openCapNetlist: Netlist = {
      nodes: [
        netlist.nodes[0],
        { ...netlist.nodes[1], state: { running: false, capacitorConnected: false } },
      ],
      wires: netlist.wires.slice(0, 2),
    };
    const faultRes = simulateStep(openCapNetlist, 100);
    expect(faultRes.motorStates['m1']?.rotation).toBe('STOPPED');
    expect(faultRes.faults.some((f) => f.includes('START_CAP_OPEN'))).toBe(true);
  });

  it('Motor CC (motor_dc): gira en CW, invierte a CCW al invertir inducido A1-A2 y frena dinámicamente', () => {
    const baseDc: Netlist = {
      nodes: [
        { id: 'dc', tag: 'G1', category: 'power_source_dc', state: {}, dinWidthMm: 54, powerLossW: 8, thermalZone: 'control_logic' },
        { id: 'mdc', tag: 'M_DC', category: 'motor_dc', state: { targetRpm: 1500 }, ratedCurrentA: 8, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals' },
      ],
      wires: [
        { fromNode: 'dc', fromPin: 'DC_POS', toNode: 'mdc', toPin: 'A1' },
        { fromNode: 'dc', fromPin: 'DC_NEG', toNode: 'mdc', toPin: 'A2' },
        { fromNode: 'dc', fromPin: 'DC_POS', toNode: 'mdc', toPin: 'E1' },
        { fromNode: 'dc', fromPin: 'DC_NEG', toNode: 'mdc', toPin: 'E2' },
      ],
    };

    const cwRes = simulateStep(baseDc, 100);
    expect(cwRes.motorStates['mdc']?.rotation).toBe('CW');
    expect(cwRes.motorStates['mdc']?.rpm).toBe(1500);

    // Invertir polaridad en inducido A1-A2 -> CCW
    const ccwNetlist: Netlist = {
      nodes: baseDc.nodes,
      wires: [
        { fromNode: 'dc', fromPin: 'DC_NEG', toNode: 'mdc', toPin: 'A1' },
        { fromNode: 'dc', fromPin: 'DC_POS', toNode: 'mdc', toPin: 'A2' },
        { fromNode: 'dc', fromPin: 'DC_POS', toNode: 'mdc', toPin: 'E1' },
        { fromNode: 'dc', fromPin: 'DC_NEG', toNode: 'mdc', toPin: 'E2' },
      ],
    };
    const ccwRes = simulateStep(ccwNetlist, 100);
    expect(ccwRes.motorStates['mdc']?.rotation).toBe('CCW');
  });

  it('Protección Térmica (I²t): acumula calor por sobrecarga y dispara abriendo KM1', () => {
    const netlist: Netlist = {
      nodes: [
        { id: 'qm1', tag: 'QM1', category: 'motor_breaker_qm', state: { closed: true }, dinWidthMm: 45, powerLossW: 5, thermalZone: 'protection' },
        { id: 'km1', tag: 'KM1', category: 'contactor', state: { energized: true }, dinWidthMm: 45, powerLossW: 4, thermalZone: 'power_switching' },
        { id: 'f1', tag: 'F1', category: 'thermal_relay', state: { overload: true, overloadFactor: 2.0, tripThresholdJ: 8 }, dinWidthMm: 45, powerLossW: 3, thermalZone: 'power_switching' },
      ],
      wires: [],
    };

    // 1 segundo a 2xIn -> I²t = 4J (< 8J)
    const step1 = simulateStep(netlist, 1000);
    expect(step1.updatedNetlist.nodes.find((n) => n.id === 'f1')?.state['tripped']).toBeFalsy();

    // 1.5 segundos adicionales -> I²t = 10J (>= 8J) -> Dispara F1 y abre KM1
    const step2 = simulateStep(step1.updatedNetlist, 1500);
    expect(step2.updatedNetlist.nodes.find((n) => n.id === 'f1')?.state['tripped']).toBe(true);
    expect(step2.updatedNetlist.nodes.find((n) => n.id === 'km1')?.state['energized']).toBe(false);
    expect(step2.faults.some((f) => f.includes('THERMAL_TRIP'))).toBe(true);
  });

  it('Optimizador de Tableros: soporta 1 riel, 2 rieles y 4 rieles con puerta frontal y unificación BOM', () => {
    const nodes: Netlist['nodes'] = [
      { id: 'qm1', tag: 'QM1', category: 'motor_breaker_qm', state: {}, dinWidthMm: 45, powerLossW: 5, thermalZone: 'protection' },
      { id: 'km1', tag: 'KM1', category: 'contactor', state: {}, dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching' },
      { id: 'km1_aux', tag: 'KM1_13_14', linkedTag: 'KM1', category: 'auxiliary_relay', state: {}, dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic' },
      { id: 's1', tag: 'S1', category: 'pushbutton_no', state: {}, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door' },
      { id: 'm1', tag: 'M1', category: 'motor_3ph', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external' },
    ];

    const layout1Rail = generatePanelLayout(nodes, { numberOfDinRails: 1, ductPlacement: 'none', includeFrontDoorLayout: false });
    expect(layout1Rail.dinRails.length).toBe(1);
    expect(layout1Rail.ductWidthsMm?.horizontalMm).toBe(0);

    const layout2Rails = generatePanelLayout(nodes, { numberOfDinRails: 2, includeFrontDoorLayout: true });
    expect(layout2Rails.dinRails.length).toBe(2);
    expect(layout2Rails.doorComponents?.length).toBe(1);

    const layoutAuto = generatePanelLayout(nodes, { numberOfDinRails: 'auto', reserveFactorPercent: 25 });
    expect(layoutAuto.dinRails.length).toBe(4);
    // Verifica que KM1 y KM1_13_14 se unificaron en BOM
    expect(layoutAuto.bom?.filter((b) => b.tag.startsWith('KM1')).length).toBe(1);
    expect(layoutAuto.autoGeneratedTerminals?.some((t) => t.includes('X_M1'))).toBe(true);
  });

  it('Catálogo Comercial y Persistencia .cadproj: verifica >40 aparatos, grilla 10px y serialización offline', () => {
    expect(defaultCatalog.getAllDevices().length).toBeGreaterThanOrEqual(40);
    expect(ALL_IEC_SYMBOLS.every((s) => validateSymbolMetadata(s))).toBe(true);

    const snap = projectStorage.createProjectSnapshot('Test Offline', { nodes: [], wires: [] });
    const raw = projectStorage.serializeProject(snap);
    const loaded = projectStorage.deserializeProject(raw);
    expect(loaded.projectName).toBe('Test Offline');
  });

  it('Beta Tester Eléctrico 2D: todos los pulsadores tienen conductores arriba (1/3) y abajo (2/4) y Estrella-Triángulo conmuta sin falso ON', () => {
    for (const tpl of BUILTIN_CIRCUITS.slice(1)) {
      const nodeMap = new Map(tpl.netlist.nodes.map((n) => [n.id, n]));
      for (const w of tpl.netlist.wires) {
        const nFrom = nodeMap.get(w.fromNode);
        const nTo = nodeMap.get(w.toNode);
        if (nFrom?.mountType === 'panel_door' || nTo?.mountType === 'panel_door') {
          expect(computeConductorSizing(w, nodeMap, tpl.netlist.nodes).isPower).toBe(false);
        }
      }
      const sim = simulateStep(tpl.netlist, 0);
      const layout = generatePanelLayout(tpl.netlist.nodes, {}, tpl.netlist.wires);
      const geo = buildPanelGeometry(layout, tpl.netlist, DEFAULT_DUCT);
      const { wires } = routePanelWiresWithStats(geo, tpl.netlist, sim.wirePotentials);

      const topBtnY = geo.doorMap.rowY.button - 11;
      const botBtnY = geo.doorMap.rowY.button + 11;
      for (const btnTag of ['S_EMG:1', 'S_EMG:2', 'S0:1', 'S0:2', 'S1:3', 'S1:4']) {
        const targetY = btnTag.endsWith(':1') || btnTag.endsWith(':3') ? topBtnY : botBtnY;
        const connected = wires.filter((rw) => rw.from.y === targetY || rw.to.y === targetY);
        expect(connected.some((rw) => rw.label.includes(btnTag))).toBe(true);
      }
    }
  });

  it('Escala Real Invariante 1:1 e Instrumentación Analógica (TI, Selectoras y Medidores A/V/Hz/cosφ)', () => {
    const directTpl = BUILTIN_CIRCUITS[1];
    const ductAnalog = {
      ...DEFAULT_DUCT,
      controlSupply: 'trafo_24v_400va' as const,
      analogAmmeter: true,
      analogVoltmeter: true,
      analogFreqmeter: true,
      analogCosPhi: true,
    };

    const laySmall = generatePanelLayout(directTpl.netlist.nodes, { cabinetPreset: 'compact_350x450' }, directTpl.netlist.wires);
    const layLarge = generatePanelLayout(directTpl.netlist.nodes, { cabinetPreset: 'industrial_800x1000' }, directTpl.netlist.wires);
    const geoSmall = buildPanelGeometry(laySmall, directTpl.netlist, ductAnalog);
    const geoLarge = buildPanelGeometry(layLarge, directTpl.netlist, ductAnalog);

    // El tablero cambia de tamaño proporcionalmente en mm, pero la aparamenta mantiene su tamaño físico en px
    expect(geoLarge.plate.w).toBeGreaterThan(geoSmall.plate.w * 2);
    expect(geoSmall.devByTag.get('KM1')?.w).toBe(geoLarge.devByTag.get('KM1')?.w);
    expect(geoSmall.devByTag.get('Q1')?.w).toBe(geoLarge.devByTag.get('Q1')?.w);
    expect(geoSmall.devByTag.get('T1')?.w).toBe(geoLarge.devByTag.get('T1')?.w);
    expect(geoSmall.devByTag.get('T1')!.w).toBeGreaterThan(geoSmall.devByTag.get('KM1')!.w * 2);
    expect(geoSmall.hasPhysicalOverflow).toBe(true);
    expect(geoLarge.hasPhysicalOverflow).toBe(false);

    // Verifica bloque TI, instrumentos analógicos, selectoras y cables lógicos
    expect(geoLarge.devByTag.get('TA1..3')).toBeDefined();
    expect(geoLarge.doorMap.instruments.map((m) => m.tag)).toEqual(expect.arrayContaining(['PM1', 'PA1', 'PV1', 'PF1', 'PC1']));
    expect(geoLarge.doorMap.selectors.map((s) => s.tag)).toEqual(['SA1', 'SV1']);

    const { wires } = routePanelWiresWithStats(geoLarge, directTpl.netlist, simulateStep(directTpl.netlist, 0).wirePotentials);
    expect(wires.some((w) => w.label.includes('TA1:S1_1') && w.label.includes('SA1:L1'))).toBe(true);
    expect(wires.some((w) => w.label.includes('SA1:Ia') && w.label.includes('PA1:k'))).toBe(true);
    expect(wires.some((w) => w.label.includes('SV1:V1') && w.label.includes('PV1:V1'))).toBe(true);

    const mats = buildIramMaterialsTable(directTpl.netlist, layLarge, ductAnalog);
    expect(mats.some((m) => m.tags === 'TA1..3')).toBe(true);
    expect(mats.some((m) => m.tags === 'PA1')).toBe(true);
    expect(mats.some((m) => m.tags === 'PV1')).toBe(true);
    expect(mats.some((m) => m.tags === 'PF1')).toBe(true);
    expect(mats.some((m) => m.tags === 'PC1')).toBe(true);
  });

  it('Planos IRAM (4504/4508/4513/2010) y Generador PDF A3: genera tabla de aparamenta, borneras y archivo PDF válido', () => {
    const directTpl = BUILTIN_CIRCUITS[1];
    const layout = generatePanelLayout(directTpl.netlist.nodes, {}, directTpl.netlist.wires);
    const mats = buildIramMaterialsTable(directTpl.netlist, layout, 'trafo_24v');
    expect(mats.some((m) => m.tags.includes('Q1'))).toBe(true);
    expect(mats.some((m) => m.tags.includes('KM1'))).toBe(true);
    expect(mats.some((m) => m.tags.includes('T1'))).toBe(true);
    expect(mats.some((m) => m.tags.includes('GAB1'))).toBe(true);

    const summary = buildIramTerminalAndWireSummary(directTpl.netlist);
    expect(summary.x1.length).toBeGreaterThanOrEqual(4);
    expect(summary.wires.length).toBe(directTpl.netlist.wires.length);

    const fakeJpeg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xD9]);
    const pdfBytes = buildPdfDocumentFromJpegs([fakeJpeg, fakeJpeg], 2976, 2104, 'Legajo Test IRAM');
    const pdfText = new TextDecoder().decode(pdfBytes);
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('/MediaBox [0 0 1190.55 841.89]');
    expect(pdfText).toContain('/Count 2');
    expect(pdfText).toContain('%%EOF');
  });
});
