import type { CircuitTemplate } from './templateTypes';

export const circuit04SinglePhase: CircuitTemplate = {
  id: '04-motor-monofasico',
  title: '4) Arranque Motor Monofásico 1~ con Capacitor (L-N Cerrado)',
  subtitle: 'Fuerza: Q1(2P) → KM1 → Motor 1~ (U1-U2 / Z1-Z2) | Mando: Q2 → S_EMG → S0 → S1//KM1(13-14) → KM1+H1 → N',
  netlist: {
    name: '04-motor-monofasico',
    description: 'Motor monofásico con bobinado de marcha y arranque con capacitor, protección Q2 y pulsador S1',
    nodes: [
      { id: 'src1', tag: 'RED_1F', category: 'power_source_ac', symbolId: 'power-source-3ph', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 180, y: 20 },
      { id: 'qm1', tag: 'Q1', category: 'mcb_2p', symbolId: 'mcb-2p', state: { closed: true, irAmps: 16 }, dinWidthMm: 36, powerLossW: 3.5, thermalZone: 'protection', x: 180, y: 130 },
      { id: 'km1', tag: 'KM1', category: 'contactor', symbolId: 'contactor-3p', state: { energized: false, mainContactsClosed: false }, dinWidthMm: 45, powerLossW: 3.5, thermalZone: 'power_switching', x: 180, y: 260 },
      { id: 'm1', tag: 'M1', category: 'motor_1ph', symbolId: 'motor-1ph', state: { running: false, capacitorConnected: true, nominalCurrentA: 6.5, powerKw: 1.5, voltageV: 220, nominalRpm: 1420 }, ratedCurrentA: 6.5, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 180, y: 420 },
      // Circuito de Mando
      { id: 'l_ctrl', tag: 'L1', category: 'power_source_ac', symbolId: 'power-line-l', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 540, y: 20 },
      { id: 'q2', tag: 'Q2', category: 'mcb_1p', symbolId: 'mcb-1p', state: { closed: true, irAmps: 6 }, dinWidthMm: 18, powerLossW: 1.5, thermalZone: 'protection', x: 550, y: 75 },
      { id: 's_emg', tag: 'S_EMG', category: 'emergency_stop', symbolId: 'emergency-stop', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 540, y: 165 },
      { id: 's0', tag: 'S0', category: 'pushbutton_nc', symbolId: 'pushbutton-nc', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 540, y: 235 },
      { id: 's1', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: { type: 'NO', pressed: false, closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 540, y: 310 },
      { id: 'km1_aux', tag: 'KM1', linkedTag: 'KM1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 630, y: 300 },
      { id: 'km1_coil', tag: 'KM1', linkedTag: 'KM1', category: 'contactor', symbolId: 'coil-a1-a2', state: { energized: false }, dinWidthMm: 0, powerLossW: 2.0, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 540, y: 400 },
      { id: 'h1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'green', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 630, y: 400 },
      { id: 'n_ctrl', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', x: 540, y: 490 },
    ],
    wires: [
      { fromNode: 'src1', fromPin: 'L1', toNode: 'qm1', toPin: '1' }, { fromNode: 'src1', fromPin: 'N', toNode: 'qm1', toPin: '3' },
      { fromNode: 'qm1', fromPin: '2', toNode: 'km1', toPin: '1' }, { fromNode: 'qm1', fromPin: '4', toNode: 'km1', toPin: '3' },
      { fromNode: 'km1', fromPin: '2', toNode: 'm1', toPin: 'U1' }, { fromNode: 'km1', fromPin: '4', toNode: 'm1', toPin: 'U2' },
      { fromNode: 'km1', fromPin: '2', toNode: 'm1', toPin: 'Z1' }, { fromNode: 'km1', fromPin: '4', toNode: 'm1', toPin: 'Z2' },
      { fromNode: 'src1', fromPin: 'PE', toNode: 'm1', toPin: 'PE' },
      { fromNode: 'l_ctrl', fromPin: 'L1', toNode: 'q2', toPin: '1' },
      { fromNode: 'q2', fromPin: '2', toNode: 's_emg', toPin: '1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 's0', toPin: '1' },
      { fromNode: 's0', fromPin: '2', toNode: 's1', toPin: '3' }, { fromNode: 's0', fromPin: '2', toNode: 'km1_aux', toPin: '13' },
      { fromNode: 's1', fromPin: '4', toNode: 'km1_coil', toPin: 'A1' }, { fromNode: 'km1_aux', fromPin: '14', toNode: 'km1_coil', toPin: 'A1' },
      { fromNode: 'km1_coil', fromPin: 'A1', toNode: 'h1', toPin: 'X1' },
      { fromNode: 'km1_coil', fromPin: 'A2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'h1', fromPin: 'X2', toNode: 'n_ctrl', toPin: 'N' },
    ],
  },
};
