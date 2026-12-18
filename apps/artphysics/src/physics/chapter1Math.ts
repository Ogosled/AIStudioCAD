/**
 * Pure physics and math engine for Chapter 1 interactive diagrams:
 * 1. Quadrature uncertainty propagation for g = 4 pi^2 L / T^2
 * 2. Dimensional homogeneity checker in [L, M, T]
 * 3. Interactive 2D/3D vector decomposition, dot product, and cross product
 */

export interface GravityUncertaintyInput {
  lengthM: number;
  sigmaLengthM: number;
  periodS: number;
  sigmaPeriodS: number;
}

export interface GravityUncertaintyResult {
  g: number;
  sigmaG: number;
  relativeG: number;
  relativePercent: number;
  relLengthTerm: number;
  relPeriodTerm: number; // 2 * (sigmaT / T)
  varianceShareLengthPct: number;
  varianceSharePeriodPct: number;
  dominantSource: 'L' | 'T' | 'balanced';
}

export function computePendulumGravityUncertainty(
  input: GravityUncertaintyInput
): GravityUncertaintyResult {
  const L = Math.max(0.05, input.lengthM);
  const T = Math.max(0.1, input.periodS);
  const dL = Math.max(0, input.sigmaLengthM);
  const dT = Math.max(0, input.sigmaPeriodS);

  const g = (4 * Math.PI * Math.PI * L) / (T * T);
  const relLengthTerm = dL / L;
  const relPeriodTerm = (2 * dT) / T;

  const varL = relLengthTerm * relLengthTerm;
  const varT = relPeriodTerm * relPeriodTerm;
  const totalVar = varL + varT;

  const relativeG = Math.sqrt(totalVar);
  const sigmaG = g * relativeG;

  const varianceShareLengthPct = totalVar > 1e-18 ? (varL / totalVar) * 100 : 50;
  const varianceSharePeriodPct = totalVar > 1e-18 ? (varT / totalVar) * 100 : 50;

  let dominantSource: 'L' | 'T' | 'balanced' = 'balanced';
  if (varianceSharePeriodPct > 60) {
    dominantSource = 'T';
  } else if (varianceShareLengthPct > 60) {
    dominantSource = 'L';
  }

  return {
    g,
    sigmaG,
    relativeG,
    relativePercent: relativeG * 100,
    relLengthTerm,
    relPeriodTerm,
    varianceShareLengthPct,
    varianceSharePeriodPct,
    dominantSource,
  };
}

export type DimensionChallengeId = 'pendulum' | 'centripetal' | 'waveSpeed';

export interface DimVector {
  L: number;
  M: number;
  T: number;
}

export interface DimensionVariableSpec {
  symbol: string;
  name: string;
  dims: DimVector;
  minExp: number;
  maxExp: number;
  step: number;
}

export interface DimensionChallengeSpec {
  id: DimensionChallengeId;
  title: string;
  targetSymbol: string;
  targetName: string;
  targetDims: DimVector;
  variables: [DimensionVariableSpec, DimensionVariableSpec, DimensionVariableSpec];
  initialExponents: [number, number, number];
  solutionExponents: [number, number, number];
  exactConstantLatex: string;
}

export const DIMENSION_CHALLENGES: DimensionChallengeSpec[] = [
  {
    id: 'pendulum',
    title: 'Periodo del péndulo simple',
    targetSymbol: 'T',
    targetName: 'Tiempo [T]',
    targetDims: { L: 0, M: 0, T: 1 },
    variables: [
      { symbol: 'L', name: 'Longitud', dims: { L: 1, M: 0, T: 0 }, minExp: -2, maxExp: 2, step: 0.5 },
      { symbol: 'm', name: 'Masa', dims: { L: 0, M: 1, T: 0 }, minExp: -2, maxExp: 2, step: 0.5 },
      { symbol: 'g', name: 'Gravedad', dims: { L: 1, M: 0, T: -2 }, minExp: -2, maxExp: 2, step: 0.5 },
    ],
    initialExponents: [1, 0.5, -1],
    solutionExponents: [0.5, 0, -0.5],
    exactConstantLatex: 'T = 2\\pi\\sqrt{\\frac{L}{g}}',
  },
  {
    id: 'centripetal',
    title: 'Fuerza centrípeta',
    targetSymbol: 'F_c',
    targetName: 'Fuerza [M L T⁻²]',
    targetDims: { L: 1, M: 1, T: -2 },
    variables: [
      { symbol: 'm', name: 'Masa', dims: { L: 0, M: 1, T: 0 }, minExp: -2, maxExp: 2, step: 0.5 },
      { symbol: 'v', name: 'Rapidez', dims: { L: 1, M: 0, T: -1 }, minExp: -2, maxExp: 2, step: 0.5 },
      { symbol: 'r', name: 'Radio', dims: { L: 1, M: 0, T: 0 }, minExp: -2, maxExp: 2, step: 0.5 },
    ],
    initialExponents: [1, 1, -1],
    solutionExponents: [1, 2, -1],
    exactConstantLatex: 'F_c = \\frac{m v^2}{r}',
  },
  {
    id: 'waveSpeed',
    title: 'Rapidez de onda en cuerda tensa',
    targetSymbol: 'v',
    targetName: 'Velocidad [L T⁻¹]',
    targetDims: { L: 1, M: 0, T: -1 },
    variables: [
      { symbol: 'F_T', name: 'Tensión', dims: { L: 1, M: 1, T: -2 }, minExp: -2, maxExp: 2, step: 0.5 },
      { symbol: '\\mu', name: 'Densidad lineal', dims: { L: -1, M: 1, T: 0 }, minExp: -2, maxExp: 2, step: 0.5 },
      { symbol: 'L', name: 'Longitud', dims: { L: 1, M: 0, T: 0 }, minExp: -2, maxExp: 2, step: 0.5 },
    ],
    initialExponents: [1, -1, 0.5],
    solutionExponents: [0.5, -0.5, 0],
    exactConstantLatex: 'v = \\sqrt{\\frac{F_T}{\\mu}}',
  },
];

export interface DimensionalEvaluationResult {
  spec: DimensionChallengeSpec;
  resultingDims: DimVector;
  deltaDims: DimVector;
  isHomogeneous: boolean;
  resultDimsLatex: string;
  targetDimsLatex: string;
}

function formatExpLatex(base: string, exp: number): string {
  const rounded = Math.round(exp * 100) / 100;
  if (Math.abs(rounded) < 1e-6) return `${base}^{0}`;
  if (Math.abs(rounded - 1) < 1e-6) return `${base}^{1}`;
  if (Math.abs(rounded - 0.5) < 1e-6) return `${base}^{1/2}`;
  if (Math.abs(rounded + 0.5) < 1e-6) return `${base}^{-1/2}`;
  return `${base}^{${rounded}}`;
}

export function formatDimVectorLatex(d: DimVector): string {
  return `[${formatExpLatex('L', d.L)}\\,${formatExpLatex('M', d.M)}\\,${formatExpLatex('T', d.T)}]`;
}

export function evaluateDimensionalFormula(
  challengeId: DimensionChallengeId,
  exponents: [number, number, number]
): DimensionalEvaluationResult {
  const spec = DIMENSION_CHALLENGES.find((c) => c.id === challengeId) ?? DIMENSION_CHALLENGES[0];

  const L =
    spec.variables[0].dims.L * exponents[0] +
    spec.variables[1].dims.L * exponents[1] +
    spec.variables[2].dims.L * exponents[2];
  const M =
    spec.variables[0].dims.M * exponents[0] +
    spec.variables[1].dims.M * exponents[1] +
    spec.variables[2].dims.M * exponents[2];
  const T =
    spec.variables[0].dims.T * exponents[0] +
    spec.variables[1].dims.T * exponents[1] +
    spec.variables[2].dims.T * exponents[2];

  const resultingDims: DimVector = {
    L: Math.round(L * 1000) / 1000,
    M: Math.round(M * 1000) / 1000,
    T: Math.round(T * 1000) / 1000,
  };

  const deltaDims: DimVector = {
    L: Math.round((resultingDims.L - spec.targetDims.L) * 1000) / 1000,
    M: Math.round((resultingDims.M - spec.targetDims.M) * 1000) / 1000,
    T: Math.round((resultingDims.T - spec.targetDims.T) * 1000) / 1000,
  };

  const isHomogeneous =
    Math.abs(deltaDims.L) < 1e-6 &&
    Math.abs(deltaDims.M) < 1e-6 &&
    Math.abs(deltaDims.T) < 1e-6;

  return {
    spec,
    resultingDims,
    deltaDims,
    isHomogeneous,
    resultDimsLatex: formatDimVectorLatex(resultingDims),
    targetDimsLatex: formatDimVectorLatex(spec.targetDims),
  };
}

export interface VectorBenchMetrics {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  magA: number;
  magB: number;
  angleADeg: number;
  angleBDeg: number;
  interiorAngleDeg: number;
  sumX: number;
  sumY: number;
  sumMag: number;
  sumAngleDeg: number;
  dot: number;
  projAScalarOnB: number;
  projAX: number;
  projAY: number;
  crossZ: number;
  crossArea: number;
  crossDirection: 'out' | 'in' | 'zero';
}

export function computeVectorBench2D(
  ax: number,
  ay: number,
  bx: number,
  by: number
): VectorBenchMetrics {
  const magA = Math.hypot(ax, ay);
  const magB = Math.hypot(bx, by);
  const angleADeg = (Math.atan2(ay, ax) * 180) / Math.PI;
  const angleBDeg = (Math.atan2(by, bx) * 180) / Math.PI;

  const dot = ax * bx + ay * by;
  const crossZ = ax * by - ay * bx;
  const crossArea = Math.abs(crossZ);

  let interiorAngleDeg = 0;
  if (magA > 1e-9 && magB > 1e-9) {
    const cosPhi = Math.max(-1, Math.min(1, dot / (magA * magB)));
    interiorAngleDeg = (Math.acos(cosPhi) * 180) / Math.PI;
  }

  const sumX = ax + bx;
  const sumY = ay + by;
  const sumMag = Math.hypot(sumX, sumY);
  const sumAngleDeg = (Math.atan2(sumY, sumX) * 180) / Math.PI;

  let projAScalarOnB = 0;
  let projAX = 0;
  let projAY = 0;
  if (magB > 1e-9) {
    projAScalarOnB = dot / magB;
    const scale = dot / (magB * magB);
    projAX = bx * scale;
    projAY = by * scale;
  }

  let crossDirection: 'out' | 'in' | 'zero' = 'zero';
  if (crossZ > 1e-4) crossDirection = 'out';
  else if (crossZ < -1e-4) crossDirection = 'in';

  return {
    ax,
    ay,
    bx,
    by,
    magA,
    magB,
    angleADeg,
    angleBDeg,
    interiorAngleDeg,
    sumX,
    sumY,
    sumMag,
    sumAngleDeg,
    dot,
    projAScalarOnB,
    projAX,
    projAY,
    crossZ,
    crossArea,
    crossDirection,
  };
}
