import type { SymbolMeta, PinType } from '@cad/shared-schemas';

const p = (id: string, label: string, x: number, y: number, type: PinType = 'power') => ({ id, label, x, y, type });

export const IEC_UNIFILAR_AND_SENSOR_SYMBOLS: SymbolMeta[] = [
  // ================= DIAGRAMA UNIFILAR (IEC 60617) =================
  {
    id: 'unifilar-source-3ph', name: 'Red Unifilar 3~ + N + PE (400V)', iecStandard: 'UNE-EN 60617-02',
    category: 'power_source_ac', dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [p('L1', '3~', 30, 60)],
  },
  {
    id: 'unifilar-breaker-1p', name: 'Interruptor Automático Unifilar 1P (Q)', iecStandard: 'UNE-EN 60617-07',
    category: 'mcb_1p', dinWidthMm: 18, powerLossW: 2.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 30, 0), p('2', '2', 30, 80)],
  },
  {
    id: 'unifilar-breaker-3p', name: 'Interruptor Automático Unifilar 3P (Q ///)', iecStandard: 'UNE-EN 60617-07',
    category: 'mcb_3p', dinWidthMm: 54, powerLossW: 6.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 30, 0), p('2', '2', 30, 80)],
  },
  {
    id: 'unifilar-contactor-3p', name: 'Contactor Unifilar 3P (KM ///)', iecStandard: 'UNE-EN 60617-07',
    category: 'contactor', dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 30, 0), p('2', '2', 30, 80)],
  },
  {
    id: 'unifilar-thermal-3p', name: 'Relé Térmico Unifilar 3P (F ///)', iecStandard: 'UNE-EN 60617-07',
    category: 'thermal_relay', dinWidthMm: 45, powerLossW: 5.0, thermalZone: 'power_switching', mountType: 'coupled_to_parent',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 30, 0), p('2', '2', 30, 80)],
  },
  {
    id: 'unifilar-transformer', name: 'Transformador Unifilar 2 Devanados (T ///)', iecStandard: 'UNE-EN 60617-06',
    category: 'control_transformer', dinWidthMm: 120, powerLossW: 15.0, thermalZone: 'top_incoming', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 30, 0), p('3', '2', 30, 80)],
  },
  {
    id: 'unifilar-motor-3ph', name: 'Motor Trifásico Unifilar 3~ (M ///)', iecStandard: 'UNE-EN 60617-06',
    category: 'motor_3ph', dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 80,
    pins: [p('U1', 'U1', 30, 0), p('PE', 'PE', 60, 50, 'pe')],
  },

  // ================= APARAMENTA MULTIPOLAR ADICIONAL (1P, 2P, 4P) =================
  {
    id: 'fuse-2p', name: 'Seccionador Portafusibles 2P (F)', iecStandard: 'UNE-EN 60617-07',
    category: 'fuse_holder', dinWidthMm: 36, powerLossW: 3.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80)],
  },
  {
    id: 'fuse-4p', name: 'Seccionador Portafusibles 4P 3F+N (F)', iecStandard: 'UNE-EN 60617-07',
    category: 'fuse_holder', dinWidthMm: 72, powerLossW: 6.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 100, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80), p('7', 'N', 80, 0, 'neutral'), p('8', 'N', 80, 80, 'neutral')],
  },
  {
    id: 'mcb-4p', name: 'Interruptor Magnetotérmico 4P 3F+N (Q)', iecStandard: 'UNE-EN 60617-07',
    category: 'mcb_4p', dinWidthMm: 72, powerLossW: 9.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 100, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80), p('7', 'N', 80, 0, 'neutral'), p('8', 'N', 80, 80, 'neutral')],
  },
  {
    id: 'rcd-4p', name: 'Interruptor Diferencial Tetrapolar 4P (ID)', iecStandard: 'UNE-EN 60617-07',
    category: 'rcd_4p', dinWidthMm: 72, powerLossW: 5.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 100, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80), p('7', 'N', 80, 0, 'neutral'), p('8', 'N', 80, 80, 'neutral')],
  },
  {
    id: 'contactor-1p', name: 'Contactor Monopolar de Fuerza 1P (KM)', iecStandard: 'UNE-EN 60617-07',
    category: 'contactor', dinWidthMm: 18, powerLossW: 2.0, thermalZone: 'power_switching', mountType: 'din_rail',
    widthPx: 40, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80)],
  },
  {
    id: 'contactor-2p', name: 'Contactor Bipolar de Fuerza 2P (KM)', iecStandard: 'UNE-EN 60617-07',
    category: 'contactor', dinWidthMm: 36, powerLossW: 3.2, thermalZone: 'power_switching', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80)],
  },
  {
    id: 'contactor-4p', name: 'Contactor Tetrapolar de Fuerza 4P (KM)', iecStandard: 'UNE-EN 60617-07',
    category: 'contactor', dinWidthMm: 72, powerLossW: 6.0, thermalZone: 'power_switching', mountType: 'din_rail',
    widthPx: 100, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80), p('7', '7', 80, 0), p('8', '8', 80, 80)],
  },
  {
    id: 'solid-state-relay', name: 'Relé de Estado Sólido SSR 3P (KA/SSR)', iecStandard: 'UNE-EN 60617-07',
    category: 'solid_state_relay', dinWidthMm: 45, powerLossW: 12.0, thermalZone: 'power_switching', mountType: 'din_rail',
    widthPx: 80, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80)],
  },
  {
    id: 'surge-arrester', name: 'Descargador Sobretensiones DPS 3P (F/SPD)', iecStandard: 'UNE-EN 60617-07',
    category: 'fuse_holder', dinWidthMm: 54, powerLossW: 0.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 80, heightPx: 70,
    pins: [p('1', 'L1', 20, 0), p('3', 'L2', 40, 0), p('5', 'L3', 60, 0), p('PE', 'PE', 40, 70, 'pe')],
  },

  // ================= SENSORES E INSTRUMENTACIÓN INDUSTRIAL (IEC 60617) =================
  {
    id: 'sensor-inductive', name: 'Sensor Proximidad Inductivo NA (B1)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [p('13', '+', 30, 0, 'control'), p('14', 'OUT', 30, 60, 'control')],
  },
  {
    id: 'sensor-capacitive', name: 'Sensor Proximidad Capacitivo NA (B2)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 0, powerLossW: 0.3, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [p('13', '+', 30, 0, 'control'), p('14', 'OUT', 30, 60, 'control')],
  },
  {
    id: 'sensor-photoelectric', name: 'Sensor Fotoeléctrico / Óptico NA (B3)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 0, powerLossW: 0.4, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [p('13', '+', 30, 0, 'control'), p('14', 'OUT', 30, 60, 'control')],
  },
  {
    id: 'sensor-pressure', name: 'Presostato Industrial P> NA (SP)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [p('13', '13', 30, 0, 'control'), p('14', '14', 30, 60, 'control')],
  },
  {
    id: 'sensor-thermostat', name: 'Termostato Industrial θ> NA (ST)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 22, powerLossW: 0.1, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [p('13', '13', 30, 0, 'control'), p('14', '14', 30, 60, 'control')],
  },
  {
    id: 'sensor-level', name: 'Interruptor de Nivel / Boya NA (SL)', iecStandard: 'UNE-EN 60617-07',
    category: 'limit_switch', dinWidthMm: 0, powerLossW: 0.1, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 60, heightPx: 60,
    pins: [p('13', '13', 30, 0, 'control'), p('14', '14', 30, 60, 'control')],
  },
  {
    id: 'phase-failure-relay', name: 'Relé Falta de Fase y Asimetría (KF)', iecStandard: 'UNE-EN 60617-07',
    category: 'phase_failure_relay', dinWidthMm: 22.5, powerLossW: 2.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 80, heightPx: 60,
    pins: [p('L1', 'L1', 20, 0), p('L2', 'L2', 40, 0), p('L3', 'L3', 60, 0), p('11', '11', 30, 60, 'control'), p('14', '14', 50, 60, 'control')],
  },
  // Instrumentación Analógica de Tablero, Transformadores de Intensidad y Llaves Selectoras (IEC 60617-08)
  {
    id: 'current-transformer-ti', name: 'Transformador de Intensidad TI (TA1 / 5A)', iecStandard: 'UNE-EN 60617-06',
    category: 'panel_meter', dinWidthMm: 45, powerLossW: 1.5, thermalZone: 'top_incoming', mountType: 'din_rail',
    widthPx: 80, heightPx: 60,
    pins: [p('P1', 'P1', 20, 0), p('P2', 'P2', 20, 60), p('S1', 'S1', 60, 20, 'control'), p('S2', 'S2', 60, 40, 'control')],
  },
  {
    id: 'selector-ammeter', name: 'Llave Selectora Amperimétrica 4 Pos. (SA1)', iecStandard: 'UNE-EN 60617-07',
    category: 'selector_switch', dinWidthMm: 48, powerLossW: 0.2, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 80, heightPx: 60,
    pins: [
      p('L1', 'L1', 10, 0, 'control'), p('L2', 'L2', 30, 0, 'control'), p('L3', 'L3', 50, 0, 'control'),
      p('COM', 'N', 70, 0, 'control'), p('Ia', 'k', 30, 60, 'control'), p('Ib', 'l', 50, 60, 'control'),
    ],
  },
  {
    id: 'selector-voltmeter', name: 'Llave Selectora Voltimétrica 7 Pos. (SV1)', iecStandard: 'UNE-EN 60617-07',
    category: 'selector_switch', dinWidthMm: 48, powerLossW: 0.2, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 80, heightPx: 60,
    pins: [
      p('L1', 'L1', 10, 0, 'control'), p('L2', 'L2', 30, 0, 'control'), p('L3', 'L3', 50, 0, 'control'),
      p('N', 'N', 70, 0, 'neutral'), p('V1', 'V1', 30, 60, 'control'), p('V2', 'V2', 50, 60, 'control'),
    ],
  },
  {
    id: 'meter-ammeter', name: 'Amperímetro Analógico Cuadrante 96×96 (PA1)', iecStandard: 'UNE-EN 60617-08',
    category: 'panel_meter', dinWidthMm: 96, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [p('k', 'k', 30, 0, 'control'), p('l', 'l', 30, 60, 'control')],
  },
  {
    id: 'meter-voltmeter', name: 'Voltímetro Analógico Cuadrante 96×96 (PV1)', iecStandard: 'UNE-EN 60617-08',
    category: 'panel_meter', dinWidthMm: 96, powerLossW: 0.5, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [p('V1', 'V1', 30, 0, 'control'), p('V2', 'V2', 30, 60, 'control')],
  },
  {
    id: 'meter-freq', name: 'Frecuencímetro Analógico 45-55 Hz (PF1)', iecStandard: 'UNE-EN 60617-08',
    category: 'panel_meter', dinWidthMm: 96, powerLossW: 1.0, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [p('1', '1', 30, 0, 'control'), p('2', '2', 30, 60, 'control')],
  },
  {
    id: 'meter-cosphi', name: 'Cofímetro Analógico Factor de Potencia (PC1)', iecStandard: 'UNE-EN 60617-08',
    category: 'panel_meter', dinWidthMm: 96, powerLossW: 1.0, thermalZone: 'control_logic', mountType: 'panel_door',
    widthPx: 60, heightPx: 60,
    pins: [
      p('U1', 'U1', 10, 0, 'control'), p('U2', 'U2', 30, 0, 'control'),
      p('I1', 'I1', 50, 0, 'control'), p('I2', 'I2', 50, 60, 'control'),
    ],
  },
];
