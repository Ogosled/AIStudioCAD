export type UnitSystem = 'SI' | 'CGS';

export interface FormattedMeasure {
  value: string;
  unit: string;
}

export function formatLength(meters: number, system: UnitSystem, decimals = 2): FormattedMeasure {
  if (system === 'CGS') {
    return { value: (meters * 100).toFixed(Math.max(0, decimals - 1)), unit: 'cm' };
  }
  return { value: meters.toFixed(decimals), unit: 'm' };
}

export function formatSpeed(mps: number, system: UnitSystem, decimals = 2): FormattedMeasure {
  if (system === 'CGS') {
    return { value: (mps * 100).toFixed(Math.max(0, decimals - 1)), unit: 'cm/s' };
  }
  return { value: mps.toFixed(decimals), unit: 'm/s' };
}

export function formatAccel(mps2: number, system: UnitSystem, decimals = 2): FormattedMeasure {
  if (system === 'CGS') {
    return { value: (mps2 * 100).toFixed(Math.max(0, decimals - 1)), unit: 'cm/s²' };
  }
  return { value: mps2.toFixed(decimals), unit: 'm/s²' };
}

export function formatEnergy(joules: number, system: UnitSystem, decimals = 2): FormattedMeasure {
  if (system === 'CGS') {
    // 1 J = 1e7 erg; display in kerg or Merg for compact readability
    const merg = joules * 10; // 10^7 erg = 10 Merg
    return { value: merg.toFixed(decimals), unit: 'Merg' };
  }
  return { value: joules.toFixed(decimals), unit: 'J' };
}
