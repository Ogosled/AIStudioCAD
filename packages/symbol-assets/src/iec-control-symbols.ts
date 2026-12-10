import type { SymbolMeta } from '@cad/shared-schemas';

export const IEC_CONTROL_SYMBOLS: SymbolMeta[] = [
  {
    id: 'coil-a1-a2', name: 'Bobina Contactor / Relé (A1-A2)', iecStandard: 'UNE-EN 60617-07',
    category: 'contactor', dinWidthMm: 0, powerLossW: 2.5, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: 'A1', label: 'A1', x: 30, y: 0, type: 'control' },
      { id: 'A2', label: 'A2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'coil-timer-on', name: 'Bobina Temporizador Conexión (KT)', iecStandard: 'UNE-EN 60617-07',
    category: 'timer_on_delay', dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: 'A1', label: 'A1', x: 30, y: 0, type: 'control' },
      { id: 'A2', label: 'A2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'coil-timer-off', name: 'Bobina Temporizador Desconexión (KT)', iecStandard: 'UNE-EN 60617-07',
    category: 'timer_off_delay', dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: 'A1', label: 'A1', x: 30, y: 0, type: 'control' },
      { id: 'A2', label: 'A2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'coil-brake', name: 'Bobina Electrofreno Magnético (YB)', iecStandard: 'UNE-EN 60617-07',
    category: 'solid_state_relay', dinWidthMm: 0, powerLossW: 8.0, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: 'A1', label: 'A1', x: 30, y: 0, type: 'control' },
      { id: 'A2', label: 'A2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'aux-contact-no', name: 'Contacto Auxiliar NA (13-14)', iecStandard: 'UNE-EN 60617-07',
    category: 'auxiliary_relay', dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '13', label: '13', x: 30, y: 0, type: 'control' },
      { id: '14', label: '14', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'aux-contact-nc', name: 'Contacto Auxiliar NC (21-22)', iecStandard: 'UNE-EN 60617-07',
    category: 'auxiliary_relay', dinWidthMm: 9, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '21', label: '21', x: 30, y: 0, type: 'control' },
      { id: '22', label: '22', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'timer-contact-no', name: 'Contacto Temp. Conexión NA (67-68)', iecStandard: 'UNE-EN 60617-07',
    category: 'auxiliary_relay', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '67', label: '67', x: 30, y: 0, type: 'control' },
      { id: '68', label: '68', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'timer-contact-nc', name: 'Contacto Temp. Conexión NC (55-56)', iecStandard: 'UNE-EN 60617-07',
    category: 'auxiliary_relay', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '55', label: '55', x: 30, y: 0, type: 'control' },
      { id: '56', label: '56', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'thermal-contact-nc', name: 'Contacto Relé Térmico NC (95-96)', iecStandard: 'UNE-EN 60617-07',
    category: 'thermal_relay', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '95', label: '95', x: 30, y: 0, type: 'control' },
      { id: '96', label: '96', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'thermal-contact-no', name: 'Contacto Relé Térmico NA (97-98)', iecStandard: 'UNE-EN 60617-07',
    category: 'thermal_relay', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '97', label: '97', x: 30, y: 0, type: 'control' },
      { id: '98', label: '98', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'pushbutton-no', name: 'Pulsador Marcha NA (3-4)', iecStandard: 'UNE-EN 60617-07',
    category: 'pushbutton_no', dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '3', label: '3', x: 30, y: 0, type: 'control' },
      { id: '4', label: '4', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'pushbutton-nc', name: 'Pulsador Parada NC (1-2)', iecStandard: 'UNE-EN 60617-07',
    category: 'pushbutton_nc', dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '1', label: '1', x: 30, y: 0, type: 'control' },
      { id: '2', label: '2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'emergency-stop', name: 'Seta Parada Emergencia NC (1-2)', iecStandard: 'UNE-EN 60617-07',
    category: 'emergency_stop', dinWidthMm: 40, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '1', label: '1', x: 30, y: 0, type: 'control' },
      { id: '2', label: '2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'selector-switch', name: 'Interruptor Selector Rotativo (3-4)', iecStandard: 'UNE-EN 60617-07',
    category: 'selector_switch', dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '3', label: '3', x: 30, y: 0, type: 'control' },
      { id: '4', label: '4', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'timer-on-delay', name: 'Bloque Temporizador KT (A1-A2 + 55-56 + 67-68)', iecStandard: 'UNE-EN 60617-07',
    category: 'timer_star_delta', dinWidthMm: 22.5, powerLossW: 1.5, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 80, heightPx: 60,
    pins: [
      { id: 'A1', label: 'A1', x: 20, y: 0, type: 'control' },
      { id: 'A2', label: 'A2', x: 20, y: 60, type: 'control' },
      { id: '55', label: '55', x: 50, y: 0, type: 'control' },
      { id: '56', label: '56', x: 50, y: 60, type: 'control' },
      { id: '67', label: '67', x: 70, y: 0, type: 'control' },
      { id: '68', label: '68', x: 70, y: 60, type: 'control' },
    ],
  },
  {
    id: 'limit-switch', name: 'Final de Carrera Mecánico (13-14 / 21-22)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: '13', label: '13', x: 20, y: 0, type: 'control' },
      { id: '14', label: '14', x: 20, y: 60, type: 'control' },
      { id: '21', label: '21', x: 40, y: 0, type: 'control' },
      { id: '22', label: '22', x: 40, y: 60, type: 'control' },
    ],
  },
  {
    id: 'pilot-light', name: 'Piloto Señalización Óptica (X1-X2)', iecStandard: 'UNE-EN 60617-08',
    category: 'pilot_light', dinWidthMm: 22, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: 'X1', label: 'X1', x: 30, y: 0, type: 'control' },
      { id: 'X2', label: 'X2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'acoustic-buzzer', name: 'Avisador Acústico / Zumbador (X1-X2)', iecStandard: 'UNE-EN 60617-08',
    category: 'pilot_light', dinWidthMm: 22, powerLossW: 1.0, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      { id: 'X1', label: 'X1', x: 30, y: 0, type: 'control' },
      { id: 'X2', label: 'X2', x: 30, y: 60, type: 'control' },
    ],
  },
  {
    id: 'terminal-block', name: 'Borne Regleta Conexión (1-2)', iecStandard: 'UNE-EN 60617-03',
    category: 'terminal_block_power', dinWidthMm: 6, powerLossW: 0.2, thermalZone: 'bottom_terminals', mountType: 'din_rail',
    widthPx: 40, heightPx: 40,
    pins: [
      { id: '1', label: '1', x: 20, y: 0, type: 'power' },
      { id: '2', label: '2', x: 20, y: 40, type: 'power' },
    ],
  },
  {
    id: 'plc-mini-relay', name: 'PLC / Relé Programable (8I/4Q)', iecStandard: 'IEC 61131-3',
    category: 'plc_module', dinWidthMm: 72, powerLossW: 4.0, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 180, heightPx: 100,
    pins: [
      { id: 'L1', label: 'L1', x: 10, y: 0, type: 'control' },
      { id: 'N', label: 'N', x: 20, y: 0, type: 'neutral' },
      { id: 'I1', label: 'I1', x: 40, y: 0, type: 'control' },
      { id: 'I2', label: 'I2', x: 60, y: 0, type: 'control' },
      { id: 'I3', label: 'I3', x: 80, y: 0, type: 'control' },
      { id: 'I4', label: 'I4', x: 100, y: 0, type: 'control' },
      { id: 'I5', label: 'I5', x: 120, y: 0, type: 'control' },
      { id: 'I6', label: 'I6', x: 140, y: 0, type: 'control' },
      { id: 'I7', label: 'I7', x: 160, y: 0, type: 'control' },
      { id: 'I8', label: 'I8', x: 170, y: 0, type: 'control' },
      { id: 'Q1.1', label: 'Q1.1', x: 20, y: 100, type: 'control' },
      { id: 'Q1.2', label: 'Q1.2', x: 40, y: 100, type: 'control' },
      { id: 'Q2.1', label: 'Q2.1', x: 60, y: 100, type: 'control' },
      { id: 'Q2.2', label: 'Q2.2', x: 80, y: 100, type: 'control' },
      { id: 'Q3.1', label: 'Q3.1', x: 100, y: 100, type: 'control' },
      { id: 'Q3.2', label: 'Q3.2', x: 120, y: 100, type: 'control' },
      { id: 'Q4.1', label: 'Q4.1', x: 140, y: 100, type: 'control' },
      { id: 'Q4.2', label: 'Q4.2', x: 160, y: 100, type: 'control' },
    ],
  },
];
