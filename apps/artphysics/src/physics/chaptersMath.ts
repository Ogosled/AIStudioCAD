/**
 * Pure, framework-independent physics calculation engines for Chapters 04–18.
 * All functions are deterministic, edge-case safe, and unit-tested via node:test.
 */

const G_EARTH = 9.81; // m/s^2
const R_GAS = 8.314462618; // J/(mol·K)
const K_COULOMB = 8.9875517923e9; // N·m^2/C^2
const HC_EV_NM = 1239.841984; // eV·nm (exact from SI h and c)

// ============================================================================
// CAP. 04 — Trabajo y Conservación de Energía (Montaña rusa con fricción)
// ============================================================================
export interface EnergyTrackPoint {
  x: number;
  h: number;
  U: number;
  K: number;
  Eth: number;
  Emech: number;
  v: number;
}

export interface EnergyTrackResult {
  points: EnergyTrackPoint[];
  initialEnergy: number;
  stopX: number | null;
  reachesEnd: boolean;
  finalSpeed: number;
  totalThermalLoss: number;
}

export function trackHeight(x: number): number {
  // Smooth roller-coaster profile over x in [0, 12] m:
  // Starts at h(0) = 6.0 m, dips to valley near x = 4.2 m, rises over hill near x = 8.4 m, ends near 2.4 m.
  const u = Math.max(0, Math.min(12, x));
  const base = 6.0 * Math.exp(-0.28 * u);
  const hill = 3.2 * Math.exp(-Math.pow((u - 8.2) / 1.9, 2));
  const endBump = 1.6 * Math.exp(-Math.pow((u - 12.0) / 2.2, 2));
  return Math.max(0.25, base + hill + endBump);
}

export function computeEnergyTrack(
  massKg: number,
  initialSpeed: number,
  muK: number,
  steps = 80
): EnergyTrackResult {
  const m = Math.max(0.1, massKg);
  const v0 = Math.max(0, initialSpeed);
  const mu = Math.max(0, muK);
  const h0 = trackHeight(0);
  const E0 = m * G_EARTH * h0 + 0.5 * m * v0 * v0;

  const points: EnergyTrackPoint[] = [];
  let stopX: number | null = null;
  const maxX = 12;

  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * maxX;
    const h = trackHeight(x);
    const U = m * G_EARTH * h;
    // Sliding friction work along gentle slope: integral(mu * m * g * cos(theta) ds) = mu * m * g * x
    const Eth = mu * m * G_EARTH * x;
    const availableK = E0 - U - Eth;

    if (stopX === null && availableK < 0) {
      stopX = x;
    }

    const K = stopX === null ? Math.max(0, availableK) : 0;
    const v = Math.sqrt((2 * K) / m);
    points.push({
      x,
      h,
      U,
      K,
      Eth: stopX === null ? Eth : E0 - U,
      Emech: U + K,
      v,
    });
  }

  const last = points[points.length - 1];
  return {
    points,
    initialEnergy: E0,
    stopX,
    reachesEnd: stopX === null,
    finalSpeed: last.v,
    totalThermalLoss: stopX === null ? mu * m * G_EARTH * maxX : Math.max(0, E0 - m * G_EARTH * trackHeight(stopX)),
  };
}

// ============================================================================
// CAP. 05 — Momento Lineal y Colisiones 1D
// ============================================================================
export interface Collision1DResult {
  v1Final: number;
  v2Final: number;
  pInitial: number;
  pFinal: number;
  kInitial: number;
  kFinal: number;
  deltaK: number;
  energyLossPercent: number;
  impulseOn1: number;
  regime: 'elástica' | 'parcialmente inelástica' | 'totalmente inelástica';
}

export function computeCollision1D(
  m1: number,
  m2: number,
  v1: number,
  v2: number,
  restitution: number
): Collision1DResult {
  const M1 = Math.max(0.1, m1);
  const M2 = Math.max(0.1, m2);
  const e = Math.max(0, Math.min(1, restitution));
  const totalM = M1 + M2;

  const pInitial = M1 * v1 + M2 * v2;
  const v1Final = (M1 * v1 + M2 * v2 - M2 * e * (v1 - v2)) / totalM;
  const v2Final = (M1 * v1 + M2 * v2 + M1 * e * (v1 - v2)) / totalM;
  const pFinal = M1 * v1Final + M2 * v2Final;

  const kInitial = 0.5 * M1 * v1 * v1 + 0.5 * M2 * v2 * v2;
  const kFinal = 0.5 * M1 * v1Final * v1Final + 0.5 * M2 * v2Final * v2Final;
  const deltaK = kFinal - kInitial;
  const energyLossPercent = kInitial > 1e-9 ? Math.max(0, (-deltaK / kInitial) * 100) : 0;
  const impulseOn1 = M1 * (v1Final - v1);

  let regime: Collision1DResult['regime'] = 'parcialmente inelástica';
  if (e >= 0.995) regime = 'elástica';
  else if (e <= 0.005) regime = 'totalmente inelástica';

  return {
    v1Final,
    v2Final,
    pInitial,
    pFinal,
    kInitial,
    kFinal,
    deltaK,
    energyLossPercent,
    impulseOn1,
    regime,
  };
}

// ============================================================================
// CAP. 06 — Gravitación Universal y Órbitas de Kepler
// ============================================================================
export type OrbitConicType = 'circular' | 'elíptica' | 'parabólica' | 'hiperbólica';

export interface KeplerOrbitResult {
  beta: number; // v0 / v_c
  eccentricity: number;
  specificEnergy: number; // in units of mu / r0
  type: OrbitConicType;
  rMin: number;
  rMax: number | null;
  semiMajorAxis: number | null;
  period: number | null; // in units where r0=1, mu=1 -> T_c = 2*pi
  points: { x: number; y: number }[];
}

export function computeKeplerOrbit(betaRaw: number, r0 = 1.0): KeplerOrbitResult {
  const beta = Math.max(0.45, Math.min(1.75, betaRaw));
  const mu = 1.0;
  const signedE = beta * beta - 1;
  const eccentricity = Math.abs(signedE);
  const specificEnergy = (mu / r0) * (0.5 * beta * beta - 1);
  const p = r0 * beta * beta; // semi-latus rectum

  let type: OrbitConicType;
  if (Math.abs(beta - 1) <= 0.015) {
    type = 'circular';
  } else if (beta < Math.SQRT2 - 0.015) {
    type = 'elíptica';
  } else if (Math.abs(beta - Math.SQRT2) <= 0.015) {
    type = 'parabólica';
  } else {
    type = 'hiperbólica';
  }

  let rMin: number;
  let rMax: number | null = null;
  let semiMajorAxis: number | null = null;
  let period: number | null = null;

  if (beta < Math.SQRT2 - 0.001) {
    const rOpposite = p / (1 - signedE);
    rMin = Math.min(r0, rOpposite);
    rMax = Math.max(r0, rOpposite);
    semiMajorAxis = 0.5 * (rMin + rMax);
    period = 2 * Math.PI * Math.sqrt(Math.pow(semiMajorAxis, 3) / mu);
  } else {
    rMin = r0;
  }

  const points: { x: number; y: number }[] = [];
  if (beta < Math.SQRT2 - 0.015) {
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const nu = (i / N) * 2 * Math.PI;
      const r = p / (1 + signedE * Math.cos(nu));
      points.push({ x: r * Math.cos(nu), y: r * Math.sin(nu) });
    }
  } else {
    // Open trajectory: restrict true anomaly within asymptote cone
    const maxAngle =
      signedE > 1 ? Math.acos(-1 / signedE) * 0.78 : Math.PI * 0.72;
    const N = 90;
    for (let i = 0; i <= N; i++) {
      const nu = -maxAngle + (i / N) * 2 * maxAngle;
      const denom = 1 + signedE * Math.cos(nu);
      if (denom > 0.08) {
        const r = Math.min(5.0, p / denom);
        points.push({ x: r * Math.cos(nu), y: r * Math.sin(nu) });
      }
    }
  }

  return {
    beta,
    eccentricity,
    specificEnergy,
    type,
    rMin,
    rMax,
    semiMajorAxis,
    period,
    points,
  };
}

// ============================================================================
// CAP. 07 — Oscilador Armónico Amortiguado y Espacio de Fases
// ============================================================================
export type DampingRegime = 'subamortiguado' | 'crítico' | 'sobreamortiguado';

export interface OscillatorSample {
  t: number;
  x: number;
  v: number;
  energy: number;
}

export interface DampedOscillatorResult {
  regime: DampingRegime;
  omega0: number;
  zeta: number;
  omegaD: number | null;
  periodD: number | null;
  samples: OscillatorSample[];
}

export function computeDampedOscillator(
  omega0Raw: number,
  zetaRaw: number,
  duration = 8.0,
  steps = 160
): DampedOscillatorResult {
  const omega0 = Math.max(0.5, omega0Raw);
  const zeta = Math.max(0, Math.min(2.5, zetaRaw));
  const x0 = 1.0;

  let regime: DampingRegime;
  let omegaD: number | null = null;
  let periodD: number | null = null;

  if (Math.abs(zeta - 1) <= 0.01) {
    regime = 'crítico';
  } else if (zeta < 1) {
    regime = 'subamortiguado';
    omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    periodD = (2 * Math.PI) / omegaD;
  } else {
    regime = 'sobreamortiguado';
  }

  const samples: OscillatorSample[] = [];
  const sqrtDiff = zeta > 1 ? Math.sqrt(zeta * zeta - 1) : 0;
  const r1 = omega0 * (-zeta + sqrtDiff);
  const r2 = omega0 * (-zeta - sqrtDiff);

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * duration;
    let x: number;
    let v: number;

    if (regime === 'subamortiguado' && omegaD !== null) {
      const env = Math.exp(-zeta * omega0 * t);
      const cosT = Math.cos(omegaD * t);
      const sinT = Math.sin(omegaD * t);
      x = x0 * env * (cosT + ((zeta * omega0) / omegaD) * sinT);
      v = -x0 * ((omega0 * omega0) / omegaD) * env * sinT;
    } else if (regime === 'crítico') {
      const env = Math.exp(-omega0 * t);
      x = x0 * (1 + omega0 * t) * env;
      v = -x0 * omega0 * omega0 * t * env;
    } else {
      const denom = r1 - r2;
      x = (x0 / denom) * (r1 * Math.exp(r2 * t) - r2 * Math.exp(r1 * t));
      v = ((x0 * r1 * r2) / denom) * (Math.exp(r2 * t) - Math.exp(r1 * t));
    }

    const energy = 0.5 * v * v + 0.5 * omega0 * omega0 * x * x;
    samples.push({ t, x, v, energy });
  }

  return {
    regime,
    omega0,
    zeta,
    omegaD,
    periodD,
    samples,
  };
}

// ============================================================================
// CAP. 08 — Ondas Estacionarias en una Cuerda Tensa
// ============================================================================
export interface StandingWaveResult {
  waveSpeed: number;
  wavelength: number;
  frequency: number;
  fundamentalFrequency: number;
  nodes: number[];
  antinodes: number[];
  profile: { x: number; y: number }[];
}

export function computeStandingWaveMode(
  lengthM: number,
  tensionN: number,
  muKgPerM: number,
  harmonic: number
): StandingWaveResult {
  const L = Math.max(0.2, lengthM);
  const T = Math.max(1, tensionN);
  const mu = Math.max(0.0005, muKgPerM);
  const n = Math.max(1, Math.min(8, Math.round(harmonic)));

  const waveSpeed = Math.sqrt(T / mu);
  const wavelength = (2 * L) / n;
  const fundamentalFrequency = waveSpeed / (2 * L);
  const frequency = n * fundamentalFrequency;

  const nodes: number[] = [];
  for (let k = 0; k <= n; k++) {
    nodes.push((k * L) / n);
  }
  const antinodes: number[] = [];
  for (let k = 0; k < n; k++) {
    antinodes.push(((k + 0.5) * L) / n);
  }

  const profile: { x: number; y: number }[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * L;
    profile.push({ x, y: Math.sin((n * Math.PI * x) / L) });
  }

  return {
    waveSpeed,
    wavelength,
    frequency,
    fundamentalFrequency,
    nodes,
    antinodes,
    profile,
  };
}

// ============================================================================
// CAP. 09 — Acústica, Nivel Sonoro y Efecto Doppler
// ============================================================================
export interface DopplerResult {
  mach: number;
  isSupersonic: boolean;
  fApproaching: number | null;
  fReceding: number;
  wavelengthFront: number | null;
  wavelengthRear: number;
  machHalfAngleDeg: number | null;
}

export function computeDopplerShift(
  f0Hz: number,
  sourceSpeedMs: number,
  soundSpeedMs = 343
): DopplerResult {
  const f0 = Math.max(20, f0Hz);
  const v = Math.max(100, soundSpeedMs);
  const vs = Math.max(0, sourceSpeedMs);
  const mach = vs / v;
  const isSupersonic = mach >= 1.0;

  const fApproaching = isSupersonic ? null : f0 * (v / (v - vs));
  const fReceding = f0 * (v / (v + vs));
  const wavelengthFront = isSupersonic ? null : (v - vs) / f0;
  const wavelengthRear = (v + vs) / f0;
  const machHalfAngleDeg = isSupersonic
    ? (Math.asin(Math.min(1, 1 / mach)) * 180) / Math.PI
    : null;

  return {
    mach,
    isSupersonic,
    fApproaching,
    fReceding,
    wavelengthFront,
    wavelengthRear,
    machHalfAngleDeg,
  };
}

export function computeDecibelLevel(intensityWm2: number): number {
  const I0 = 1e-12;
  return 10 * Math.log10(Math.max(I0, intensityWm2) / I0);
}

// ============================================================================
// CAP. 10 — Gases Ideales y Primera Ley (Procesos P-V)
// ============================================================================
export type GasProcessType = 'isobárico' | 'isocórico' | 'isotérmico' | 'adiabático';

export interface GasProcessResult {
  process: GasProcessType;
  P1kPa: number;
  P2kPa: number;
  T1K: number;
  T2K: number;
  V1L: number;
  V2L: number;
  workJ: number;
  deltaUJ: number;
  heatQJ: number;
  curve: { V: number; P: number }[];
}

export function computeIdealGasProcess(
  process: GasProcessType,
  moles: number,
  T1K: number,
  V1L: number,
  ratioRaw: number,
  gamma = 5 / 3
): GasProcessResult {
  const n = Math.max(0.1, moles);
  const T1 = Math.max(100, T1K);
  const V1 = Math.max(1, V1L); // liters
  const ratio = Math.max(0.4, Math.min(3.0, ratioRaw));
  const Cv = R_GAS / (gamma - 1);

  const V1m3 = V1 * 1e-3;
  const P1Pa = (n * R_GAS * T1) / V1m3;

  let V2 = V1 * ratio;
  let T2 = T1;
  let P2Pa = P1Pa;
  let workJ = 0;

  if (process === 'isobárico') {
    T2 = T1 * ratio;
    P2Pa = P1Pa;
    workJ = P1Pa * (V2 - V1) * 1e-3;
  } else if (process === 'isocórico') {
    V2 = V1;
    T2 = T1 * ratio;
    P2Pa = P1Pa * ratio;
    workJ = 0;
  } else if (process === 'isotérmico') {
    T2 = T1;
    P2Pa = P1Pa / ratio;
    workJ = n * R_GAS * T1 * Math.log(ratio);
  } else {
    // adiabático reversible: T V^(gamma-1) = const, P V^gamma = const
    T2 = T1 * Math.pow(V1 / V2, gamma - 1);
    P2Pa = P1Pa * Math.pow(V1 / V2, gamma);
    workJ = -n * Cv * (T2 - T1);
  }

  const deltaUJ = n * Cv * (T2 - T1);
  const heatQJ = process === 'adiabático' ? 0 : deltaUJ + workJ;

  const curve: { V: number; P: number }[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const frac = i / N;
    if (process === 'isocórico') {
      const P = (P1Pa + frac * (P2Pa - P1Pa)) / 1000;
      curve.push({ V: V1, P });
    } else {
      const V = V1 + frac * (V2 - V1);
      let PPa: number;
      if (process === 'isobárico') PPa = P1Pa;
      else if (process === 'isotérmico') PPa = P1Pa * (V1 / V);
      else PPa = P1Pa * Math.pow(V1 / V, gamma);
      curve.push({ V, P: PPa / 1000 });
    }
  }

  return {
    process,
    P1kPa: P1Pa / 1000,
    P2kPa: P2Pa / 1000,
    T1K: T1,
    T2K: T2,
    V1L: V1,
    V2L: V2,
    workJ,
    deltaUJ,
    heatQJ,
    curve,
  };
}

// ============================================================================
// CAP. 11 — Ciclo de Carnot y Entropía del Universo
// ============================================================================
export interface CarnotResult {
  etaCarnot: number;
  etaActual: number;
  workKj: number;
  qColdKj: number;
  deltaSH_JK: number;
  deltaSC_JK: number;
  deltaSUniverse_JK: number;
  isReversible: boolean;
}

export function computeCarnotEngine(
  TH_K: number,
  TC_K: number,
  qHotKj: number,
  carnotFraction: number
): CarnotResult {
  const TC = Math.max(50, TC_K);
  const TH = Math.max(TC + 10, TH_K);
  const QH = Math.max(1, qHotKj);
  const alpha = Math.max(0.1, Math.min(1.0, carnotFraction));

  const etaCarnot = 1 - TC / TH;
  const etaActual = alpha * etaCarnot;
  const workKj = etaActual * QH;
  const qColdKj = QH - workKj;

  const deltaSH_JK = (-QH * 1000) / TH;
  const deltaSC_JK = (qColdKj * 1000) / TC;
  const deltaSUniverse_JK = Math.max(0, deltaSH_JK + deltaSC_JK);

  return {
    etaCarnot,
    etaActual,
    workKj,
    qColdKj,
    deltaSH_JK,
    deltaSC_JK,
    deltaSUniverse_JK,
    isReversible: Math.abs(1 - alpha) < 1e-4,
  };
}

// ============================================================================
// CAP. 12 — Electrostática y Ley de Gauss (Esfera / Cascarón)
// ============================================================================
export type GaussGeometry = 'cascarón' | 'sólida';

export interface GaussSphereResult {
  qEncMicroC: number;
  fieldKVm: number;
  potentialKV: number;
  fieldSurfaceKVm: number;
  profile: { r: number; E: number; V: number }[];
}

export function computeGaussSphere(
  geometry: GaussGeometry,
  radiusM: number,
  chargeMicroC: number,
  probeRadiusM: number
): GaussSphereResult {
  const R = Math.max(0.2, radiusM);
  const Q = chargeMicroC * 1e-6; // C
  const rProbe = Math.max(0.02, probeRadiusM);

  const evalAt = (r: number) => {
    let qEnc: number;
    let E: number;
    let V: number;
    if (r >= R) {
      qEnc = Q;
      E = (K_COULOMB * Q) / (r * r);
      V = (K_COULOMB * Q) / r;
    } else if (geometry === 'cascarón') {
      qEnc = 0;
      E = 0;
      V = (K_COULOMB * Q) / R;
    } else {
      const ratio = r / R;
      qEnc = Q * ratio * ratio * ratio;
      E = (K_COULOMB * Q * r) / (R * R * R);
      V = ((K_COULOMB * Q) / (2 * R)) * (3 - ratio * ratio);
    }
    return { qEnc, E, V };
  };

  const atProbe = evalAt(rProbe);
  const fieldSurfaceKVm = ((K_COULOMB * Math.abs(Q)) / (R * R)) / 1000;

  const profile: { r: number; E: number; V: number }[] = [];
  const maxR = Math.max(3 * R, 3.0);
  const N = 90;
  for (let i = 1; i <= N; i++) {
    const r = (i / N) * maxR;
    const val = evalAt(r);
    profile.push({ r, E: val.E / 1000, V: val.V / 1000 });
  }

  return {
    qEncMicroC: atProbe.qEnc * 1e6,
    fieldKVm: atProbe.E / 1000,
    potentialKV: atProbe.V / 1000,
    fieldSurfaceKVm,
    profile,
  };
}

// ============================================================================
// CAP. 13 — Fuerza de Lorentz, Radio de Larmor y Deriva E×B
// ============================================================================
export interface LorentzCyclotronResult {
  omegaC: number;
  larmorRadius: number;
  periodS: number;
  driftSpeed: number; // E / B (also Wien filter speed)
  isWienBalanced: boolean;
  trajectory: { x: number; y: number }[];
}

export function computeLorentzCyclotron(
  qOverM: number,
  vPerp: number,
  B: number,
  E: number
): LorentzCyclotronResult {
  const qm = Math.max(0.2, Math.abs(qOverM));
  const Bsafe = Math.max(0.2, Math.abs(B));
  const v0 = Math.max(0.5, vPerp);

  const omegaC = qm * Bsafe;
  const larmorRadius = v0 / omegaC;
  const periodS = (2 * Math.PI) / omegaC;
  const driftSpeed = E / Bsafe;

  // Exact analytical trajectory for q>0, B along +z, E along +y, initial v = (v0, 0) at (0,0):
  // v_x(t) = v_d + (v0 - v_d) cos(w t),  v_y(t) = -(v0 - v_d) sin(w t)
  // Wait: F = q(E y_hat + v x B z_hat) = q( (v_y B) x_hat + (E - v_x B) y_hat ).
  // Check: dv_x/dt = w v_y, dv_y/dt = w (v_d - v_x).
  // With v_x(0)=v0, v_y(0)=0 -> v_x(t) = v_d + (v0 - v_d) cos(w t), v_y(t) = -(v0 - v_d) sin(w t).
  // Integrate from (0,0):
  // x(t) = v_d t + ((v0 - v_d)/w) sin(w t)
  // y(t) = ((v0 - v_d)/w) (cos(w t) - 1)
  const deltaV = v0 - driftSpeed;
  const isWienBalanced = Math.abs(deltaV) <= 0.15;

  const trajectory: { x: number; y: number }[] = [];
  const totalTime = 2.2 * periodS;
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * totalTime;
    const x = driftSpeed * t + (deltaV / omegaC) * Math.sin(omegaC * t);
    const y = (deltaV / omegaC) * (Math.cos(omegaC * t) - 1);
    trajectory.push({ x, y });
  }

  return {
    omegaC,
    larmorRadius,
    periodS,
    driftSpeed,
    isWienBalanced,
    trajectory,
  };
}

// ============================================================================
// CAP. 14 — Ley de Faraday-Lenz (Alternador de Bobina Rotatoria)
// ============================================================================
export interface FaradayCoilResult {
  maxFluxMwb: number; // mWb per turn
  peakEmfV: number;
  rmsEmfV: number;
  frequencyHz: number;
  samples: { angleDeg: number; fluxNorm: number; emfV: number }[];
}

export function computeFaradayCoil(
  turnsN: number,
  fieldBT: number,
  areaCm2: number,
  omegaRadS: number
): FaradayCoilResult {
  const N = Math.max(1, Math.round(turnsN));
  const B = Math.max(0.05, fieldBT);
  const A = Math.max(1, areaCm2) * 1e-4; // m^2
  const omega = Math.max(1, omegaRadS);

  const maxFluxWb = B * A;
  const peakEmfV = N * B * A * omega;
  const rmsEmfV = peakEmfV / Math.SQRT2;
  const frequencyHz = omega / (2 * Math.PI);

  const samples: { angleDeg: number; fluxNorm: number; emfV: number }[] = [];
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const angleDeg = (i / steps) * 360;
    const rad = (angleDeg * Math.PI) / 180;
    samples.push({
      angleDeg,
      fluxNorm: Math.cos(rad),
      emfV: peakEmfV * Math.sin(rad),
    });
  }

  return {
    maxFluxMwb: maxFluxWb * 1000,
    peakEmfV,
    rmsEmfV,
    frequencyHz,
    samples,
  };
}

// ============================================================================
// CAP. 15 — Óptica Geométrica: Ley de Snell y Reflexión Interna Total
// ============================================================================
export interface SnellResult {
  theta1Deg: number;
  theta2Deg: number | null;
  criticalAngleDeg: number | null;
  isTotalInternalReflection: boolean;
  brewsterAngleDeg: number;
}

export function computeSnellRefraction(
  n1Raw: number,
  n2Raw: number,
  theta1DegRaw: number
): SnellResult {
  const n1 = Math.max(1.0, n1Raw);
  const n2 = Math.max(1.0, n2Raw);
  const theta1Deg = Math.max(0, Math.min(89, theta1DegRaw));
  const theta1Rad = (theta1Deg * Math.PI) / 180;

  const criticalAngleDeg =
    n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
  const sinTheta2 = (n1 / n2) * Math.sin(theta1Rad);
  const isTotalInternalReflection = sinTheta2 >= 1.0 - 1e-9;
  const theta2Deg = isTotalInternalReflection
    ? null
    : (Math.asin(Math.max(-1, Math.min(1, sinTheta2))) * 180) / Math.PI;
  const brewsterAngleDeg = (Math.atan(n2 / n1) * 180) / Math.PI;

  return {
    theta1Deg,
    theta2Deg,
    criticalAngleDeg,
    isTotalInternalReflection,
    brewsterAngleDeg,
  };
}

// ============================================================================
// CAP. 16 — Doble Rendija de Young con Envolvente de Difracción
// ============================================================================
export interface DoubleSlitResult {
  firstInterferenceDeg: number;
  firstDiffractionMinDeg: number;
  missingOrder: number;
  samples: { angleDeg: number; intensity: number; envelope: number }[];
}

export function computeDoubleSlitPattern(
  wavelengthNm: number,
  slitSepUm: number,
  slitWidthUm: number
): DoubleSlitResult {
  const lamUm = Math.max(0.38, Math.min(0.75, wavelengthNm / 1000));
  const a = Math.max(1.0, slitWidthUm);
  const d = Math.max(a + 0.5, slitSepUm);

  const firstInterferenceDeg = (Math.asin(Math.min(1, lamUm / d)) * 180) / Math.PI;
  const firstDiffractionMinDeg = (Math.asin(Math.min(1, lamUm / a)) * 180) / Math.PI;
  const missingOrder = d / a;

  const maxAngleDeg = Math.min(25, Math.max(4, firstDiffractionMinDeg * 2.2));
  const samples: { angleDeg: number; intensity: number; envelope: number }[] = [];
  const N = 200;

  for (let i = 0; i <= N; i++) {
    const angleDeg = -maxAngleDeg + (i / N) * 2 * maxAngleDeg;
    const sinT = Math.sin((angleDeg * Math.PI) / 180);
    const alpha = (Math.PI * a * sinT) / lamUm;
    const beta = (Math.PI * d * sinT) / lamUm;
    const sinc = Math.abs(alpha) < 1e-6 ? 1 : Math.sin(alpha) / alpha;
    const envelope = sinc * sinc;
    const interference = Math.cos(beta) * Math.cos(beta);
    samples.push({
      angleDeg,
      intensity: envelope * interference,
      envelope,
    });
  }

  return {
    firstInterferenceDeg,
    firstDiffractionMinDeg,
    missingOrder,
    samples,
  };
}

// ============================================================================
// CAP. 17 — Relatividad Especial y Efecto Fotoeléctrico
// ============================================================================
export interface RelativityResult {
  beta: number;
  gamma: number;
  dilatedTimeYears: number;
  contractedLengthM: number;
  kineticOverRestEnergy: number;
}

export function computeRelativity(
  betaRaw: number,
  properTimeYears = 1.0,
  restLengthM = 100.0
): RelativityResult {
  const beta = Math.max(0, Math.min(0.995, betaRaw));
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  return {
    beta,
    gamma,
    dilatedTimeYears: properTimeYears * gamma,
    contractedLengthM: restLengthM / gamma,
    kineticOverRestEnergy: gamma - 1,
  };
}

export interface PhotoelectricResult {
  photonEnergyEv: number;
  thresholdWavelengthNm: number;
  emitted: boolean;
  kMaxEv: number;
  stoppingVoltageV: number;
}

export function computePhotoelectric(
  wavelengthNmRaw: number,
  workFunctionEvRaw: number
): PhotoelectricResult {
  const lam = Math.max(150, Math.min(900, wavelengthNmRaw));
  const phi = Math.max(1.0, workFunctionEvRaw);
  const photonEnergyEv = HC_EV_NM / lam;
  const thresholdWavelengthNm = HC_EV_NM / phi;
  const diff = photonEnergyEv - phi;
  const emitted = diff > 0;
  const kMaxEv = emitted ? diff : 0;

  return {
    photonEnergyEv,
    thresholdWavelengthNm,
    emitted,
    kMaxEv,
    stoppingVoltageV: kMaxEv,
  };
}

// ============================================================================
// CAP. 18 — Mínimos Cuadrados y Diagnóstico de Residuales
// ============================================================================
export interface ResidualPoint {
  x: number;
  y: number;
  yHat: number;
  residual: number;
}

export interface LinearFitDiagnosis {
  slope: number;
  intercept: number;
  rSquared: number;
  rmse: number;
  systematicBiasDetected: boolean;
  points: ResidualPoint[];
}

// Deterministic pseudo-normal zero-mean noise offsets for 12 laboratory points
const FIXED_NOISE = [
  0.42, -0.58, 0.31, -0.22, 0.55, -0.48, 0.26, -0.35, 0.44, -0.51, 0.29, -0.13,
];

export function computeLinearVsQuadFit(
  quadCurvature: number,
  noiseAmplitude: number
): LinearFitDiagnosis {
  const n = FIXED_NOISE.length;
  const rawPoints = FIXED_NOISE.map((eps, i) => {
    const x = i * 0.5; // 0.0 to 5.5 s
    const y = 0.8 + 1.6 * x + quadCurvature * x * x + noiseAmplitude * eps;
    return { x, y };
  });

  const meanX = rawPoints.reduce((s, p) => s + p.x, 0) / n;
  const meanY = rawPoints.reduce((s, p) => s + p.y, 0) / n;

  let sxx = 0;
  let sxy = 0;
  for (const p of rawPoints) {
    sxx += (p.x - meanX) * (p.x - meanX);
    sxy += (p.x - meanX) * (p.y - meanY);
  }

  const slope = sxx > 1e-12 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  let ssTot = 0;
  const points: ResidualPoint[] = rawPoints.map((p) => {
    const yHat = intercept + slope * p.x;
    const residual = p.y - yHat;
    ssRes += residual * residual;
    ssTot += (p.y - meanY) * (p.y - meanY);
    return { x: p.x, y: p.y, yHat, residual };
  });

  const rSquared = ssTot > 1e-12 ? 1 - ssRes / ssTot : 1;
  const rmse = Math.sqrt(ssRes / n);

  // Detect parabolic arch in residuals: compare endpoints mean vs center mean
  const edgeMean =
    (points[0].residual + points[1].residual + points[n - 2].residual + points[n - 1].residual) / 4;
  const midMean =
    (points[4].residual + points[5].residual + points[6].residual + points[7].residual) / 4;
  const systematicBiasDetected = Math.abs(edgeMean - midMean) > Math.max(0.35, rmse * 0.85);

  return {
    slope,
    intercept,
    rSquared,
    rmse,
    systematicBiasDetected,
    points,
  };
}
