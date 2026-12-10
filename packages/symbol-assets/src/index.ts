import type { SymbolMeta, Pin, ComponentCategory } from '@cad/shared-schemas';
import { IEC_POWER_SYMBOLS } from './iec-power-symbols';
import { IEC_CONTROL_SYMBOLS } from './iec-control-symbols';
import { IEC_UNIFILAR_AND_SENSOR_SYMBOLS } from './iec-unifilar-sensor-symbols';

export { IEC_POWER_SYMBOLS } from './iec-power-symbols';
export { IEC_CONTROL_SYMBOLS } from './iec-control-symbols';
export { IEC_UNIFILAR_AND_SENSOR_SYMBOLS } from './iec-unifilar-sensor-symbols';

export const ALL_IEC_SYMBOLS: SymbolMeta[] = [
  ...IEC_POWER_SYMBOLS,
  ...IEC_CONTROL_SYMBOLS,
  ...IEC_UNIFILAR_AND_SENSOR_SYMBOLS,
];

let runtimeCustomSymbols: SymbolMeta[] = [];

export function registerCustomSymbols(symbols: SymbolMeta[]): void {
  runtimeCustomSymbols = [...symbols];
}

export function getCustomSymbols(): SymbolMeta[] {
  return runtimeCustomSymbols;
}

export function snapPinToGrid(pin: Pin): Pin {
  return {
    ...pin,
    x: Math.round(pin.x / 10) * 10,
    y: Math.round(pin.y / 10) * 10,
  };
}

export function validateSymbolMetadata(meta: SymbolMeta): boolean {
  return meta.pins.every((p) => p.x % 10 === 0 && p.y % 10 === 0);
}

export function getSymbolById(id: string): SymbolMeta | undefined {
  return runtimeCustomSymbols.find((s) => s.id === id) || ALL_IEC_SYMBOLS.find((s) => s.id === id);
}

export function getDefaultSymbolForCategory(category: ComponentCategory): SymbolMeta {
  const match = ALL_IEC_SYMBOLS.find((s) => s.category === category);
  if (match) return match;
  if (category === 'breaker' || category === 'motor_breaker_qm') {
    return ALL_IEC_SYMBOLS.find((s) => s.id === 'motor-breaker-qm')!;
  }
  if (category === 'pushbutton' || category === 'pushbutton_no') {
    return ALL_IEC_SYMBOLS.find((s) => s.id === 'pushbutton-no')!;
  }
  if (category === 'motor_3ph' || category === 'motor_3ph_ind') {
    return ALL_IEC_SYMBOLS.find((s) => s.id === 'motor-3ph-3t')!;
  }
  return ALL_IEC_SYMBOLS[0];
}
