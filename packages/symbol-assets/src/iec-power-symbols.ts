import type { SymbolMeta, PinType } from '@cad/shared-schemas';

const p = (id: string, label: string, x: number, y: number, type: PinType = 'power') => ({ id, label, x, y, type });

export const IEC_POWER_SYMBOLS: SymbolMeta[] = [
  {
    id: 'power-source-3ph', name: 'Alimentación Trifásica L1-L2-L3-N-PE', iecStandard: 'UNE-EN 60617-02',
    category: 'power_source_ac', dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', mountType: 'din_rail',
    widthPx: 100, heightPx: 60,
    pins: [p('L1', 'L1', 20, 60), p('L2', 'L2', 40, 60), p('L3', 'L3', 60, 60), p('N', 'N', 80, 60, 'neutral'), p('PE', 'PE', 100, 60, 'pe')],
  },
  {
    id: 'power-line-l', name: 'Alimentación Fase Mando (L)', iecStandard: 'UNE-EN 60617-02',
    category: 'power_source_ac', dinWidthMm: 0, powerLossW: 0, thermalZone: 'top_incoming', mountType: 'din_rail',
    widthPx: 60, heightPx: 40,
    pins: [p('L1', 'L', 30, 40, 'control')],
  },
  {
    id: 'power-line-n', name: 'Alimentación Neutro Mando (N)', iecStandard: 'UNE-EN 60617-02',
    category: 'power_source_ac', dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'din_rail',
    widthPx: 60, heightPx: 40,
    pins: [p('N', 'N', 30, 0, 'neutral')],
  },
  {
    id: 'power-source-dc', name: 'Fuente Alimentación CC (+24V / 0V)', iecStandard: 'UNE-EN 60617-06',
    category: 'power_source_dc', dinWidthMm: 54, powerLossW: 8.5, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [p('L1', 'L1', 20, 0), p('N', 'N', 40, 0, 'neutral'), p('DC_POS', '+', 20, 60, 'control'), p('DC_NEG', '-', 40, 60, 'control')],
  },
  {
    id: 'transformer-1ph', name: 'Transformador Monofásico (T1)', iecStandard: 'UNE-EN 60617-06',
    category: 'control_transformer', dinWidthMm: 105, powerLossW: 12.0, thermalZone: 'top_incoming', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [p('1', '1', 20, 0), p('2', '2', 40, 0), p('3', '3', 20, 60, 'control'), p('4', '4', 40, 60, 'control')],
  },
  {
    id: 'rectifier-bridge', name: 'Puente Rectificador de Diodos (G1)', iecStandard: 'UNE-EN 60617-06',
    category: 'power_supply_dc', dinWidthMm: 36, powerLossW: 4.0, thermalZone: 'control_logic', mountType: 'din_rail',
    widthPx: 60, heightPx: 60,
    pins: [p('1', '1', 20, 0), p('2', '2', 40, 0), p('3', '+', 20, 60, 'control'), p('4', '-', 40, 60, 'control')],
  },
  {
    id: 'fuse-1p', name: 'Fusible Cilíndrico 1P (F)', iecStandard: 'UNE-EN 60617-07',
    category: 'fuse_holder', dinWidthMm: 18, powerLossW: 1.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 40, heightPx: 60,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 60)],
  },
  {
    id: 'fuse-3p', name: 'Seccionador Portafusibles 3P (F)', iecStandard: 'UNE-EN 60617-07',
    category: 'fuse_holder', dinWidthMm: 54, powerLossW: 4.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 80, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80)],
  },
  {
    id: 'motor-breaker-qm', name: 'Disyuntor Guardamotor 3P (Q1)', iecStandard: 'UNE-EN 60617-07',
    category: 'motor_breaker_qm', dinWidthMm: 45, powerLossW: 6.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 80, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80)],
  },
  {
    id: 'mcb-1p', name: 'Interruptor Magnetotérmico 1P (Q)', iecStandard: 'UNE-EN 60617-07',
    category: 'mcb_1p', dinWidthMm: 18, powerLossW: 2.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 40, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80)],
  },
  {
    id: 'mcb-2p', name: 'Interruptor Magnetotérmico 2P (Q)', iecStandard: 'UNE-EN 60617-07',
    category: 'mcb_2p', dinWidthMm: 36, powerLossW: 4.0, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80)],
  },
  {
    id: 'mcb-3p', name: 'Interruptor Magnetotérmico 3P (Q)', iecStandard: 'UNE-EN 60617-07',
    category: 'mcb_3p', dinWidthMm: 54, powerLossW: 7.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 80, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80)],
  },
  {
    id: 'rcd-2p', name: 'Interruptor Diferencial 2P (ID)', iecStandard: 'UNE-EN 60617-07',
    category: 'rcd_2p', dinWidthMm: 36, powerLossW: 3.5, thermalZone: 'protection', mountType: 'din_rail',
    widthPx: 60, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0, 'neutral'), p('4', '4', 40, 80, 'neutral')],
  },
  {
    id: 'contactor-3p', name: 'Contactor Tripolar de Fuerza (KM)', iecStandard: 'UNE-EN 60617-07',
    category: 'contactor', dinWidthMm: 45, powerLossW: 4.5, thermalZone: 'power_switching', mountType: 'din_rail',
    widthPx: 80, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80)],
  },
  {
    id: 'thermal-relay', name: 'Relé Térmico Tripolar Fuerza (F1)', iecStandard: 'UNE-EN 60617-07',
    category: 'thermal_relay', dinWidthMm: 45, powerLossW: 5.5, thermalZone: 'power_switching', mountType: 'coupled_to_parent',
    widthPx: 80, heightPx: 80,
    pins: [p('1', '1', 20, 0), p('2', '2', 20, 80), p('3', '3', 40, 0), p('4', '4', 40, 80), p('5', '5', 60, 0), p('6', '6', 60, 80)],
  },
  {
    id: 'motor-3ph-3t', name: 'Motor Trifásico Jaula Ardilla 3~ (M1)', iecStandard: 'UNE-EN 60617-06',
    category: 'motor_3ph', dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 80, heightPx: 80,
    pins: [p('U1', 'U1', 20, 0), p('V1', 'V1', 40, 0), p('W1', 'W1', 60, 0), p('PE', 'PE', 80, 40, 'pe')],
  },
  {
    id: 'motor-3ph-6t', name: 'Motor Trifásico 6 Bornes Y/Δ (M1)', iecStandard: 'UNE-EN 60617-06',
    category: 'motor_3ph_ind', dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 80, heightPx: 80,
    pins: [
      p('U1', 'U1', 20, 0), p('V1', 'V1', 40, 0), p('W1', 'W1', 60, 0), p('PE', 'PE', 80, 40, 'pe'),
      p('U2', 'U2', 20, 80), p('V2', 'V2', 40, 80), p('W2', 'W2', 60, 80),
    ],
  },
  {
    id: 'motor-1ph', name: 'Motor Monofásico 1~ + Condensador', iecStandard: 'UNE-EN 60617-06',
    category: 'motor_1ph', dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 100, heightPx: 80,
    pins: [p('U1', 'U1', 20, 0), p('U2', 'U2', 40, 0, 'neutral'), p('Z1', 'Z1', 60, 0), p('Z2', 'Z2', 80, 0, 'neutral'), p('PE', 'PE', 80, 80, 'pe')],
  },
  {
    id: 'motor-dc', name: 'Motor CC Excitación Independiente M=', iecStandard: 'UNE-EN 60617-06',
    category: 'motor_dc', dinWidthMm: 0, powerLossW: 0, thermalZone: 'bottom_terminals', mountType: 'field_external',
    widthPx: 100, heightPx: 80,
    pins: [p('A1', 'A1', 20, 0), p('A2', 'A2', 40, 0), p('E1', 'E1', 60, 0, 'control'), p('E2', 'E2', 80, 0, 'control')],
  },
];
