export interface PhysicalConstant {
  symbol: string;
  latex: string;
  name: string;
  value: string;
  copyValue: string;
  unit: string;
}

export const PHYSICAL_CONSTANTS: PhysicalConstant[] = [
  { symbol: 'g', latex: 'g', name: 'Gravedad estándar', value: '9.81', copyValue: '9.81', unit: 'm/s²' },
  { symbol: 'c', latex: 'c', name: 'Velocidad de la luz', value: '2.998 × 10⁸', copyValue: '2.998e8', unit: 'm/s' },
  { symbol: 'G', latex: 'G', name: 'Constante gravitacional', value: '6.674 × 10⁻¹¹', copyValue: '6.674e-11', unit: 'N·m²/kg²' },
  { symbol: 'R', latex: 'R', name: 'Constante de gases', value: '8.314', copyValue: '8.314', unit: 'J/(mol·K)' },
  { symbol: 'kB', latex: 'k_B', name: 'Constante de Boltzmann', value: '1.381 × 10⁻²³', copyValue: '1.381e-23', unit: 'J/K' },
  { symbol: 'NA', latex: 'N_A', name: 'Número de Avogadro', value: '6.022 × 10²³', copyValue: '6.022e23', unit: '1/mol' },
  { symbol: 'e', latex: 'e', name: 'Carga elemental', value: '1.602 × 10⁻¹⁹', copyValue: '1.602e-19', unit: 'C' },
  { symbol: 'ε0', latex: '\\varepsilon_0', name: 'Permitividad del vacío', value: '8.854 × 10⁻¹²', copyValue: '8.854e-12', unit: 'F/m' },
  { symbol: 'μ0', latex: '\\mu_0', name: 'Permeabilidad del vacío', value: '4π × 10⁻⁷', copyValue: '1.2566e-6', unit: 'T·m/A' },
  { symbol: 'h', latex: 'h', name: 'Constante de Planck', value: '6.626 × 10⁻³⁴', copyValue: '6.626e-34', unit: 'J·s' },
];

export type UnitCategory = 'length' | 'speed' | 'accel' | 'time' | 'energy' | 'temp' | 'pressure' | 'freq' | 'percent' | 'dimless';

interface UnitDef {
  id: string;
  label: string;
  category: UnitCategory;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

const UNIT_DEFS: UnitDef[] = [
  // Length (base: m)
  { id: 'm', label: 'm', category: 'length', toBase: (v) => v, fromBase: (v) => v },
  { id: 'cm', label: 'cm', category: 'length', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
  { id: 'mm', label: 'mm', category: 'length', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
  { id: 'km', label: 'km', category: 'length', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
  // Speed (base: m/s)
  { id: 'm/s', label: 'm/s', category: 'speed', toBase: (v) => v, fromBase: (v) => v },
  { id: 'cm/s', label: 'cm/s', category: 'speed', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
  { id: 'km/h', label: 'km/h', category: 'speed', toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
  { id: 'u/s', label: 'u/s', category: 'speed', toBase: (v) => v, fromBase: (v) => v },
  // Accel (base: m/s²)
  { id: 'm/s²', label: 'm/s²', category: 'accel', toBase: (v) => v, fromBase: (v) => v },
  { id: 'm/s2', label: 'm/s²', category: 'accel', toBase: (v) => v, fromBase: (v) => v },
  { id: 'cm/s²', label: 'cm/s²', category: 'accel', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
  { id: 'cm/s2', label: 'cm/s²', category: 'accel', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
  // Time (base: s)
  { id: 's', label: 's', category: 'time', toBase: (v) => v, fromBase: (v) => v },
  { id: 'ms', label: 'ms', category: 'time', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
  { id: 'min', label: 'min', category: 'time', toBase: (v) => v * 60, fromBase: (v) => v / 60 },
  // Energy (base: J)
  { id: 'j', label: 'J', category: 'energy', toBase: (v) => v, fromBase: (v) => v },
  { id: 'kj', label: 'kJ', category: 'energy', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
  { id: 'ev', label: 'eV', category: 'energy', toBase: (v) => v * 1.602176634e-19, fromBase: (v) => v / 1.602176634e-19 },
  { id: 'cal', label: 'cal', category: 'energy', toBase: (v) => v * 4.184, fromBase: (v) => v / 4.184 },
  { id: 'erg', label: 'erg', category: 'energy', toBase: (v) => v * 1e-7, fromBase: (v) => v * 1e7 },
  // Temperature (base: K)
  { id: 'k', label: 'K', category: 'temp', toBase: (v) => v, fromBase: (v) => v },
  { id: '°c', label: '°C', category: 'temp', toBase: (v) => v + 273.15, fromBase: (v) => v - 273.15 },
  { id: 'c', label: '°C', category: 'temp', toBase: (v) => v + 273.15, fromBase: (v) => v - 273.15 },
  // Pressure (base: Pa)
  { id: 'pa', label: 'Pa', category: 'pressure', toBase: (v) => v, fromBase: (v) => v },
  { id: 'kpa', label: 'kPa', category: 'pressure', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
  { id: 'atm', label: 'atm', category: 'pressure', toBase: (v) => v * 101325, fromBase: (v) => v / 101325 },
  { id: 'bar', label: 'bar', category: 'pressure', toBase: (v) => v * 1e5, fromBase: (v) => v / 1e5 },
  // Frequency (base: Hz)
  { id: 'hz', label: 'Hz', category: 'freq', toBase: (v) => v, fromBase: (v) => v },
  { id: 'khz', label: 'kHz', category: 'freq', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
  // Percent & dimensionless
  { id: '%', label: '%', category: 'percent', toBase: (v) => v, fromBase: (v) => v },
  { id: 'adim.', label: 'adim.', category: 'dimless', toBase: (v) => v, fromBase: (v) => v },
  { id: 'n·m', label: 'N·m', category: 'energy', toBase: (v) => v, fromBase: (v) => v },
  { id: 'v', label: 'V', category: 'dimless', toBase: (v) => v, fromBase: (v) => v },
];

export const CONVERTER_GROUPS: { id: UnitCategory; label: string; units: string[] }[] = [
  { id: 'length', label: 'Longitud', units: ['m', 'cm', 'mm', 'km'] },
  { id: 'speed', label: 'Velocidad', units: ['m/s', 'km/h', 'cm/s'] },
  { id: 'energy', label: 'Energía', units: ['J', 'kJ', 'cal', 'eV', 'erg'] },
  { id: 'temp', label: 'Temperatura', units: ['K', '°C'] },
  { id: 'pressure', label: 'Presión', units: ['Pa', 'kPa', 'atm', 'bar'] },
];

function findUnit(raw: string): UnitDef | undefined {
  const norm = raw.trim().toLowerCase().replace(/\s+/g, '');
  return UNIT_DEFS.find((u) => u.id === norm);
}

export function convertUnitValue(value: number, fromUnit: string, toUnit: string): number | null {
  const fromDef = findUnit(fromUnit);
  const toDef = findUnit(toUnit);
  if (!fromDef || !toDef || fromDef.category !== toDef.category) return null;
  return toDef.fromBase(fromDef.toBase(value));
}

export interface ParsedDimensionalAnswer {
  value: number;
  unit: string | null;
  convertedValue: number | null;
  dimensionMismatch: boolean;
}

/**
 * Parses a student's answer that may include an optional unit (e.g., "4077 cm" or "40.77 m" or "40.77").
 * Automatically converts compatible units into `expectedUnit`, and detects dimensional mismatches.
 */
export function parseDimensionalAnswer(
  rawInput: string,
  expectedUnit?: string
): ParsedDimensionalAnswer | null {
  const cleaned = rawInput.trim().replace(',', '.');
  const match = cleaned.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z°%²·/.-]+)?$/i);
  if (!match) return null;

  const value = Number.parseFloat(match[1]);
  if (!Number.isFinite(value)) return null;

  const enteredUnit = match[2]?.trim() || null;
  if (!enteredUnit || !expectedUnit) {
    return { value, unit: enteredUnit, convertedValue: value, dimensionMismatch: false };
  }

  // Exact string match (case-insensitive)
  if (enteredUnit.toLowerCase() === expectedUnit.trim().toLowerCase()) {
    return { value, unit: enteredUnit, convertedValue: value, dimensionMismatch: false };
  }

  const converted = convertUnitValue(value, enteredUnit, expectedUnit);
  if (converted !== null) {
    return { value, unit: enteredUnit, convertedValue: converted, dimensionMismatch: false };
  }

  return { value, unit: enteredUnit, convertedValue: null, dimensionMismatch: true };
}
