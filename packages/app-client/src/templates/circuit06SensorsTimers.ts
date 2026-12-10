import type { CircuitTemplate } from './templateTypes';

export const circuit06SensorsTimers: CircuitTemplate = {
  id: '06-sensores-temporizadores',
  title: '6) Automatismo con Sensores (B1/SL1) y Temporizadores ON/OFF',
  subtitle: 'Fuerza: Q1 → KM1 → F1 → M1 | Mando: S1 → KA1 + Sensor Inductivo B1 → KT1 (TON 3s) + Sensor Nivel SL1 → KT2 (TOF 4s) y Aux. vinculados',
  netlist: {
    name: '06-sensores-temporizadores',
    description: 'Ciclo automatizado con sensor inductivo B1 (contacto aux NC vinculado), boya de nivel SL1 (aux NA vinculado), temporizador TON KT1 y TOF KT2',
    nodes: [
      // Fuerza Trifásica
      { id: 'src', tag: 'RED_3F', category: 'power_source_ac', symbolId: 'power-source-3ph', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 120, y: 20 },
      { id: 'qm1', tag: 'Q1', category: 'motor_breaker_qm', symbolId: 'motor-breaker-qm', state: { closed: true, irAmps: 10 }, dinWidthMm: 45, powerLossW: 5.0, thermalZone: 'protection', x: 120, y: 120 },
      { id: 'km1', tag: 'KM1', category: 'contactor', symbolId: 'contactor-3p', state: { energized: false, mainContactsClosed: false }, dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching', x: 120, y: 240 },
      { id: 'f1', tag: 'F1', category: 'thermal_relay', symbolId: 'thermal-relay', state: { tripped: false, overload: false, irAmps: 9.0, tripThresholdJ: 10 }, dinWidthMm: 45, powerLossW: 3.5, thermalZone: 'power_switching', mountType: 'coupled_to_parent', x: 120, y: 360 },
      { id: 'm1', tag: 'M1', category: 'motor_3ph', symbolId: 'motor-3ph-3t', state: { running: false, nominalCurrentA: 9.0, powerKw: 4.0, voltageV: 380, nominalRpm: 1450 }, ratedCurrentA: 9.0, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 120, y: 480 },

      // Cabecera Mando
      { id: 'l_ctrl', tag: 'L1', category: 'power_source_ac', symbolId: 'power-line-l', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', x: 430, y: 20 },
      { id: 'q2', tag: 'Q2', category: 'mcb_1p', symbolId: 'mcb-1p', state: { closed: true, irAmps: 6 }, dinWidthMm: 18, powerLossW: 1.5, thermalZone: 'protection', x: 440, y: 75 },
      { id: 'f1_nc', tag: 'F1', linkedTag: 'F1', category: 'thermal_relay', symbolId: 'thermal-contact-nc', state: { type: 'NC', closed: true, tripped: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 430, y: 165 },
      { id: 's_emg', tag: 'S_EMG', category: 'emergency_stop', symbolId: 'emergency-stop', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 430, y: 235 },
      { id: 's0', tag: 'S0', category: 'pushbutton_nc', symbolId: 'pushbutton-nc', state: { type: 'NC', pressed: false, closed: true }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 430, y: 305 },

      // Columna 1 Mando: Marcha S1 + Enclavamiento Relé Auxiliar KA1
      { id: 's1', tag: 'S1', category: 'pushbutton_no', symbolId: 'pushbutton-no', state: { type: 'NO', pressed: false, closed: false }, dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door', x: 430, y: 380 },
      { id: 'ka1_aux', tag: 'KA1', linkedTag: 'KA1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 520, y: 380 },
      { id: 'ka1_coil', tag: 'KA1', category: 'auxiliary_relay', symbolId: 'coil-a1-a2', state: { energized: false, coilVoltage: '220V AC' }, dinWidthMm: 18, powerLossW: 1.5, thermalZone: 'control_logic', x: 430, y: 470 },

      // Columna 2 Mando: Sensor Inductivo B1 → Temporizador Conexión TON KT1 (3s)
      { id: 'b1', tag: 'B1', category: 'limit_switch', symbolId: 'sensor-inductive', state: { type: 'NO', actuated: false, pressed: false, closed: false }, dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 610, y: 380 },
      { id: 'kt1', tag: 'KT1', category: 'timer_on_delay', symbolId: 'coil-timer-on', state: { delaySec: 3, elapsedSec: 0, timing: false, done: false }, dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic', x: 610, y: 470 },

      // Columna 3 Mando: Contacto Temporizado KT1 (67-68 NA) → Motor KM1 + Piloto Verde H1
      { id: 'kt1_no', tag: 'KT1', linkedTag: 'KT1', category: 'auxiliary_relay', symbolId: 'timer-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 700, y: 380 },
      { id: 'km1_coil', tag: 'KM1', linkedTag: 'KM1', category: 'contactor', symbolId: 'coil-a1-a2', state: { energized: false, coilVoltage: '220V AC' }, dinWidthMm: 0, powerLossW: 2.0, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 700, y: 470 },
      { id: 'h1', tag: 'H1', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'green', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 780, y: 470 },

      // Columna 4 Mando: Contacto Aux. NC Vinculado a B1 → Piloto Ámbar H3 (Indica Sensor B1 libre)
      { id: 'b1_aux_nc', tag: 'B1', linkedTag: 'B1', category: 'auxiliary_relay', symbolId: 'aux-contact-nc', state: { type: 'NC', closed: true }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 860, y: 380 },
      { id: 'h3', tag: 'H3', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'amber', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 860, y: 470 },

      // Columna 5 Mando: Sensor Nivel SL1 → Aux. SL1 (13-14) → Temporizador Desconexión TOF KT2 (4s) → Aux. KT2 → Piloto Azul H2
      { id: 'sl1', tag: 'SL1', category: 'limit_switch', symbolId: 'sensor-level', state: { type: 'NO', actuated: false, pressed: false, closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'bottom_terminals', mountType: 'field_external', x: 950, y: 305 },
      { id: 'sl1_aux_no', tag: 'SL1', linkedTag: 'SL1', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 950, y: 380 },
      { id: 'kt2', tag: 'KT2', category: 'timer_off_delay', symbolId: 'coil-timer-off', state: { delaySec: 4, elapsedSec: 0, timing: false, done: false }, dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic', x: 950, y: 470 },
      { id: 'kt2_no', tag: 'KT2', linkedTag: 'KT2', category: 'auxiliary_relay', symbolId: 'aux-contact-no', state: { type: 'NO', closed: false }, dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent', x: 1040, y: 380 },
      { id: 'h2', tag: 'H2', category: 'pilot_light', symbolId: 'pilot-light', state: { color: 'blue', lit: false }, dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door', x: 1040, y: 470 },

      // Barra Neutro N Común
      { id: 'n_ctrl', tag: 'N', category: 'power_source_ac', symbolId: 'power-line-n', state: {}, dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', x: 430, y: 550 },
    ],
    wires: [
      // Fuerza
      { fromNode: 'src', fromPin: 'L1', toNode: 'qm1', toPin: '1' },
      { fromNode: 'src', fromPin: 'L2', toNode: 'qm1', toPin: '3' },
      { fromNode: 'src', fromPin: 'L3', toNode: 'qm1', toPin: '5' },
      { fromNode: 'qm1', fromPin: '2', toNode: 'km1', toPin: '1' },
      { fromNode: 'qm1', fromPin: '4', toNode: 'km1', toPin: '3' },
      { fromNode: 'qm1', fromPin: '6', toNode: 'km1', toPin: '5' },
      { fromNode: 'km1', fromPin: '2', toNode: 'f1', toPin: '1' },
      { fromNode: 'km1', fromPin: '4', toNode: 'f1', toPin: '3' },
      { fromNode: 'km1', fromPin: '6', toNode: 'f1', toPin: '5' },
      { fromNode: 'f1', fromPin: '2', toNode: 'm1', toPin: 'U1' },
      { fromNode: 'f1', fromPin: '4', toNode: 'm1', toPin: 'V1' },
      { fromNode: 'f1', fromPin: '6', toNode: 'm1', toPin: 'W1' },
      { fromNode: 'src', fromPin: 'PE', toNode: 'm1', toPin: 'PE' },

      // Cadena Seguridad + Auto-retención KA1
      { fromNode: 'l_ctrl', fromPin: 'L1', toNode: 'q2', toPin: '1' },
      { fromNode: 'q2', fromPin: '2', toNode: 'f1_nc', toPin: '95' },
      { fromNode: 'f1_nc', fromPin: '96', toNode: 's_emg', toPin: '1' },
      { fromNode: 's_emg', fromPin: '2', toNode: 's0', toPin: '1' },
      { fromNode: 's0', fromPin: '2', toNode: 's1', toPin: '3' },
      { fromNode: 's0', fromPin: '2', toNode: 'ka1_aux', toPin: '13' },
      { fromNode: 's1', fromPin: '4', toNode: 'ka1_coil', toPin: 'A1' },
      { fromNode: 'ka1_aux', fromPin: '14', toNode: 'ka1_coil', toPin: 'A1' },

      // Barra de fase habilitada tras KA1 (alimenta sensores y contactos)
      { fromNode: 'ka1_coil', fromPin: 'A1', toNode: 'b1', toPin: '13' },
      { fromNode: 'ka1_coil', fromPin: 'A1', toNode: 'kt1_no', toPin: '67' },
      { fromNode: 'ka1_coil', fromPin: 'A1', toNode: 'b1_aux_nc', toPin: '21' },
      { fromNode: 's0', fromPin: '2', toNode: 'sl1_aux_no', toPin: '13' },
      { fromNode: 's0', fromPin: '2', toNode: 'kt2_no', toPin: '13' },

      // Lazo B1 -> KT1(TON) -> KM1 + H1
      { fromNode: 'b1', fromPin: '14', toNode: 'kt1', toPin: 'A1' },
      { fromNode: 'kt1_no', fromPin: '68', toNode: 'km1_coil', toPin: 'A1' },
      { fromNode: 'km1_coil', fromPin: 'A1', toNode: 'h1', toPin: 'X1' },

      // Lazo Aux NC de B1 -> H3
      { fromNode: 'b1_aux_nc', fromPin: '22', toNode: 'h3', toPin: 'X1' },

      // Lazo Sensor Nivel SL1 (Aux NA vinculado) -> KT2(TOF) -> H2
      { fromNode: 'sl1_aux_no', fromPin: '14', toNode: 'kt2', toPin: 'A1' },
      { fromNode: 'kt2_no', fromPin: '14', toNode: 'h2', toPin: 'X1' },

      // Barra Neutro Común N
      { fromNode: 'ka1_coil', fromPin: 'A2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'kt1', fromPin: 'A2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'km1_coil', fromPin: 'A2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'h1', fromPin: 'X2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'h3', fromPin: 'X2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'kt2', fromPin: 'A2', toNode: 'n_ctrl', toPin: 'N' },
      { fromNode: 'h2', fromPin: 'X2', toNode: 'n_ctrl', toPin: 'N' },
    ],
  },
};
