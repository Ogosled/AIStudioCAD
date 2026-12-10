import type { CircuitTemplate } from './templateTypes';

export const circuit05DcMotor: CircuitTemplate = {
  id: '05-motor-cc',
  title: '5) Accionamiento y Frenado de Motor CC (M=)',
  subtitle: 'Fuerza: Fuente 24V CC + Q1(2P) + KM1 → Inducido (A1-A2) y Campo (E1-E2) | Mando: Q2 + S_EMG + S0 + S1//KM1(13-14) + H1',
  netlist: {
    name: '05-motor-cc',
    description: 'Control de motor CC de excitación independiente con protección termomagnética de mando Q2 y pulsador S1',
    nodes: [
      { id: 'psu1', tag: 'G1', category: 'power_source_dc', symbolId: 'power-source-dc', state: {}, dinWidthMm: 54, powerLossW: 9.5, thermalZone: 'control_logic', x: 180, y: 30 },
      { id: 'qm1', tag: 'Q1', category: 'mcb_2p', symbolId: 'mcb-2p', state: { closed: true, irAmps: 16 }, dinWidthMm: 36, powerLossW: 3.0, thermalZone: 'protection', x: 180, y: 140 },
      { id: 'km1', tag: 'KM1', category: 'contactor', symbolId: 'contactor-3p', state: { energized: false, mainContactsClosed: false }, dinWidthMm: 45, powerLossW: 3.0, thermalZone: 'power_switching', x: 180, y: 270 },
      { id: 'm1', tag: 'M1', category: 'motor_dc', symbolId: 'motor-dc', state: { running: false, dynamicBraking: false, targetRpm: 1500, nominalCurrentA: 8.0 }, ratedCurrentA: 8.0, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 180, y: 430 },
      // Circuito de Mando en 24V CC
      { id: 'q2', tag: 'Q2', category: 'mcb_1p', symbolId: 'mcb-1p', state: { closed: true, irAmps: 4 }, dinWidthMm: 18, powerLossW: 1.0, thermalZone: 'protection', x: 550, y: 75 },
      { id: 's_emg', tag: 'S_EMG', category: 'emergency_stop', symbolId: 'emergency-stop', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 540, y: 165 },
      { id: 's0', tag: 'S0', category: 'pushbutton_nc', symbolId: 'pushbutton-nc', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 540, y: 235 },
      { id: 's1', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: { type: 'NO', pressed: false, closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 540, y: 310 },
      { id: 'km1_aux', tag: 'KM1', linkedTag: 'KM1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 630, y: 300 },
      { id: 'km1_coil', tag: 'KM1', linkedTag: 'KM1', category: 'contactor', symbolId: 'coil-a1-a2', state: { energized: false, coilVoltage: '24V CC' }, dinWidthMm: 0, powerLossW: 1.5, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 540, y: 400 },
      { id: 'h1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'green', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 630, y: 400 },
    ],
    wires: [
      { fromNode: 'psu1', fromPin: 'DC_POS', toNode: 'qm1', toPin: '1' }, { fromNode: 'psu1', fromPin: 'DC_NEG', toNode: 'qm1', toPin: '3' },
      { fromNode: 'qm1', fromPin: '2', toNode: 'km1', toPin: '1' }, { fromNode: 'qm1', fromPin: '4', toNode: 'km1', toPin: '3' },
      { fromNode: 'km1', fromPin: '2', toNode: 'm1', toPin: 'A1' }, { fromNode: 'km1', fromPin: '4', toNode: 'm1', toPin: 'A2' },
      { fromNode: 'km1', fromPin: '2', toNode: 'm1', toPin: 'E1' }, { fromNode: 'km1', fromPin: '4', toNode: 'm1', toPin: 'E2' },
      // Mando alimentado de la salida de Q1 (DC_POS)
      { fromNode: 'qm1', fromPin: '2', toNode: 'q2', toPin: '1' },
      { fromNode: 'q2', fromPin: '2', toNode: 's_emg', toPin: '1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 's0', toPin: '1' },
      { fromNode: 's0', fromPin: '2', toNode: 's1', toPin: '3' }, { fromNode: 's0', fromPin: '2', toNode: 'km1_aux', toPin: '13' },
      { fromNode: 's1', fromPin: '4', toNode: 'km1_coil', toPin: 'A1' }, { fromNode: 'km1_aux', fromPin: '14', toNode: 'km1_coil', toPin: 'A1' },
      { fromNode: 'km1_coil', fromPin: 'A1', toNode: 'h1', toPin: 'X1' },
      { fromNode: 'km1_coil', fromPin: 'A2', toNode: 'qm1', toPin: '4' },
      { fromNode: 'h1', fromPin: 'X2', toNode: 'qm1', toPin: '4' },
    ],
  },
};
