/**
 * Pure physics engines for Chapter 3 (Leyes de Newton y Dinámica) interactive diagrams.
 * Decoupled from React so every force balance, threshold angle, and speed bound can be unit-tested.
 */

export const STD_G = 9.81;

/* ============================================================================
 * 1. Coupled Atwood & Horizontal Table-Pulley System
 * ============================================================================ */
export type AtwoodMode = 'vertical' | 'table';

export interface AtwoodInput {
  mode: AtwoodMode;
  m1Kg: number; // Left hanging mass (vertical) OR table block mass (table)
  m2Kg: number; // Right hanging mass (driving weight)
  muK?: number; // Kinetic friction on horizontal table (only in 'table' mode)
  muS?: number; // Static friction on horizontal table (only in 'table' mode)
  g?: number;
}

export interface AtwoodResult {
  acceleration: number; // m/s^2 (positive = m2 descends)
  tension: number; // N
  weight1: number; // m1 * g (N)
  weight2: number; // m2 * g (N)
  frictionForce: number; // N (table mode only, 0 in vertical)
  isStatic: boolean;
  /** Tension ratio relative to heavier driving weight (or m2*g) */
  tensionToWeight2Ratio: number;
}

export function computeAtwoodSystem(input: AtwoodInput): AtwoodResult {
  const g = input.g ?? STD_G;
  const m1 = Math.max(0.1, input.m1Kg);
  const m2 = Math.max(0.1, input.m2Kg);
  const w1 = m1 * g;
  const w2 = m2 * g;

  if (input.mode === 'vertical') {
    const a = ((m2 - m1) / (m1 + m2)) * g;
    const T = ((2 * m1 * m2) / (m1 + m2)) * g;
    return {
      acceleration: a,
      tension: T,
      weight1: w1,
      weight2: w2,
      frictionForce: 0,
      isStatic: Math.abs(m2 - m1) < 1e-9,
      tensionToWeight2Ratio: T / w2,
    };
  }

  // Horizontal table with m1 resting on surface and m2 hanging over ideal pulley
  const muS = Math.max(0, input.muS ?? 0.35);
  const muK = Math.min(muS, Math.max(0, input.muK ?? 0.25));
  const fsMax = muS * w1;

  if (w2 <= fsMax + 1e-9) {
    return {
      acceleration: 0,
      tension: w2,
      weight1: w1,
      weight2: w2,
      frictionForce: w2,
      isStatic: true,
      tensionToWeight2Ratio: 1,
    };
  }

  const fk = muK * w1;
  const a = (w2 - fk) / (m1 + m2);
  const T = w2 - m2 * a; // equals fk + m1 * a

  return {
    acceleration: a,
    tension: T,
    weight1: w1,
    weight2: w2,
    frictionForce: fk,
    isStatic: false,
    tensionToWeight2Ratio: T / w2,
  };
}

/* ============================================================================
 * 2. Inclined Plane Free-Body Diagram & Amontons-Coulomb Friction
 * ============================================================================ */
export interface InclinedPlaneInput {
  massKg: number;
  angleDeg: number; // 0..60 deg
  muS: number; // Static friction coefficient
  muK: number; // Kinetic friction coefficient (<= muS)
  g?: number;
}

export interface InclinedPlaneResult {
  weight: number; // mg (N)
  normal: number; // mg cos(alpha) (N)
  parallelGravity: number; // mg sin(alpha) (N)
  maxStaticFriction: number; // mu_s N (N)
  kineticFriction: number; // mu_k N (N)
  activeFriction: number; // Actual f acting up the plane (N)
  netParallelForce: number; // Down-slope net force (N)
  acceleration: number; // Down-slope acceleration (m/s^2)
  criticalAngleDeg: number; // arctan(mu_s) in degrees
  regime: 'static' | 'imminent' | 'sliding';
}

export function computeInclinedPlaneDynamics(input: InclinedPlaneInput): InclinedPlaneResult {
  const g = input.g ?? STD_G;
  const m = Math.max(0.1, input.massKg);
  const alphaDeg = Math.max(0, Math.min(85, input.angleDeg));
  const alphaRad = (alphaDeg * Math.PI) / 180;
  const muS = Math.max(0, input.muS);
  const muK = Math.min(muS, Math.max(0, input.muK));

  const weight = m * g;
  const normal = weight * Math.cos(alphaRad);
  const parallelGravity = weight * Math.sin(alphaRad);
  const maxStaticFriction = muS * normal;
  const kineticFriction = muK * normal;
  const criticalAngleDeg = (Math.atan(muS) * 180) / Math.PI;

  const margin = parallelGravity - maxStaticFriction;
  if (margin > 1e-6) {
    const netParallelForce = Math.max(0, parallelGravity - kineticFriction);
    return {
      weight,
      normal,
      parallelGravity,
      maxStaticFriction,
      kineticFriction,
      activeFriction: kineticFriction,
      netParallelForce,
      acceleration: netParallelForce / m,
      criticalAngleDeg,
      regime: 'sliding',
    };
  }

  const regime =
    maxStaticFriction > 1e-6 && parallelGravity >= 0.94 * maxStaticFriction ? 'imminent' : 'static';

  return {
    weight,
    normal,
    parallelGravity,
    maxStaticFriction,
    kineticFriction,
    activeFriction: parallelGravity,
    netParallelForce: 0,
    acceleration: 0,
    criticalAngleDeg,
    regime,
  };
}

/* ============================================================================
 * 3. Banked Curve Circular Dynamics with Static Friction
 * ============================================================================ */
export interface BankedCurveInput {
  radiusM: number; // m
  bankDeg: number; // degrees (0..40)
  muS: number; // tire-road static friction
  speedMs: number; // current speed (m/s)
  massKg?: number;
  g?: number;
}

export interface BankedCurveResult {
  idealSpeedMs: number; // sqrt(r g tan(theta)) — zero friction needed
  minSpeedMs: number; // 0 if tan(theta) <= mu_s
  maxSpeedMs: number | null; // null (infinite theoretical) if mu_s * tan(theta) >= 1
  centripetalAccel: number; // v^2 / r
  requiredFrictionRatio: number; // f / N needed along slope (+ = inward/downslope, - = outward/upslope)
  frictionDirection: 'inward' | 'outward' | 'zero';
  status: 'safe' | 'skid-out' | 'slide-in';
  normalForceN: number; // N at current speed (if not skidding)
  frictionForceN: number; // signed friction along slope (N)
}

export function computeBankedCurveDynamics(input: BankedCurveInput): BankedCurveResult {
  const g = input.g ?? STD_G;
  const r = Math.max(10, input.radiusM);
  const thetaDeg = Math.max(0, Math.min(45, input.bankDeg));
  const theta = (thetaDeg * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const tanT = Math.tan(theta);
  const muS = Math.max(0, input.muS);
  const v = Math.max(0, input.speedMs);
  const m = Math.max(1, input.massKg ?? 1200);

  const idealSpeedMs = Math.sqrt(r * g * tanT);

  // Max speed (friction pointing down-slope / inward):
  // v_max^2 = r g (sinT + muS cosT) / (cosT - muS sinT)
  const denomMax = cosT - muS * sinT;
  const maxSpeedMs =
    denomMax > 1e-6 ? Math.sqrt((r * g * (sinT + muS * cosT)) / denomMax) : null;

  // Min speed (friction pointing up-slope / outward):
  // v_min^2 = r g (sinT - muS cosT) / (cosT + muS sinT)
  const numMin = sinT - muS * cosT;
  const minSpeedMs =
    numMin > 1e-6 ? Math.sqrt((r * g * numMin) / (cosT + muS * sinT)) : 0;

  const ac = (v * v) / r;

  // Solve exact N and f (positive f = down-slope/inward) from:
  // Horizontal (radial): N sinT + f cosT = m ac
  // Vertical:            N cosT - f sinT = m g
  const normalForceN = m * (g * cosT + ac * sinT);
  const frictionForceN = m * (ac * cosT - g * sinT);
  const requiredFrictionRatio = normalForceN > 1e-9 ? frictionForceN / normalForceN : 0;

  let frictionDirection: 'inward' | 'outward' | 'zero' = 'zero';
  if (requiredFrictionRatio > 0.004) frictionDirection = 'inward';
  else if (requiredFrictionRatio < -0.004) frictionDirection = 'outward';

  let status: 'safe' | 'skid-out' | 'slide-in' = 'safe';
  if (maxSpeedMs !== null && v > maxSpeedMs + 1e-4) {
    status = 'skid-out';
  } else if (v < minSpeedMs - 1e-4) {
    status = 'slide-in';
  }

  return {
    idealSpeedMs,
    minSpeedMs,
    maxSpeedMs,
    centripetalAccel: ac,
    requiredFrictionRatio,
    frictionDirection,
    status,
    normalForceN,
    frictionForceN,
  };
}
