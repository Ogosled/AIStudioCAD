export interface ProjectileParams {
  v0: number; // m/s
  angleDeg: number; // degrees
  gravity: number; // m/s^2
  initialHeight: number; // m
  dragCoeff?: number; // aerodynamic drag factor k = (rho * Cd * A) / (2 * m) in 1/m
}

export interface ProjectileMetrics {
  flightTime: number; // s
  range: number; // m
  maxHeight: number; // m
  timeToApex: number; // s
  vx0: number;
  vy0: number;
}

export interface ProjectileSample {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
}

export function computeProjectileMetrics(params: ProjectileParams): ProjectileMetrics {
  const g = Math.max(0.1, params.gravity);
  const rad = (params.angleDeg * Math.PI) / 180;
  const vx0 = params.v0 * Math.cos(rad);
  const vy0 = params.v0 * Math.sin(rad);
  const h0 = Math.max(0, params.initialHeight);

  const discriminant = vy0 * vy0 + 2 * g * h0;
  const flightTime = (vy0 + Math.sqrt(Math.max(0, discriminant))) / g;
  const range = vx0 * flightTime;
  const timeToApex = Math.max(0, vy0 / g);
  const maxHeight = h0 + (vy0 > 0 ? (vy0 * vy0) / (2 * g) : 0);

  return {
    flightTime,
    range,
    maxHeight,
    timeToApex,
    vx0,
    vy0,
  };
}

export function sampleProjectileAt(params: ProjectileParams, t: number): ProjectileSample {
  const g = Math.max(0.1, params.gravity);
  const metrics = computeProjectileMetrics(params);
  const clampedT = Math.max(0, Math.min(t, metrics.flightTime));
  const x = metrics.vx0 * clampedT;
  const y = Math.max(
    0,
    Math.max(0, params.initialHeight) + metrics.vy0 * clampedT - 0.5 * g * clampedT * clampedT
  );
  const vx = metrics.vx0;
  const vy = metrics.vy0 - g * clampedT;
  const speed = Math.hypot(vx, vy);
  return { t: clampedT, x, y, vx, vy, speed };
}

export function generateProjectileTrajectory(
  params: ProjectileParams,
  segments = 64
): ProjectileSample[] {
  const metrics = computeProjectileMetrics(params);
  const samples: ProjectileSample[] = [];
  const count = Math.max(2, segments);
  for (let i = 0; i <= count; i++) {
    const t = (metrics.flightTime * i) / count;
    samples.push(sampleProjectileAt(params, t));
  }
  return samples;
}

/**
 * RK4 integrator for quadratic aerodynamic drag: a = -g j - k * |v| * v.
 * Returns sampled trajectory until landing (y = 0) plus real range, maxHeight, and flightTime.
 */
export function simulateProjectileWithDrag(
  params: ProjectileParams,
  dt = 0.015,
  maxSteps = 1200
): { samples: ProjectileSample[]; range: number; maxHeight: number; flightTime: number } {
  const k = Math.max(0, params.dragCoeff ?? 0);
  if (k < 1e-6) {
    const ideal = generateProjectileTrajectory(params, 80);
    const m = computeProjectileMetrics(params);
    return { samples: ideal, range: m.range, maxHeight: m.maxHeight, flightTime: m.flightTime };
  }

  const g = Math.max(0.1, params.gravity);
  const rad = (params.angleDeg * Math.PI) / 180;
  let x = 0;
  let y = Math.max(0, params.initialHeight);
  let vx = params.v0 * Math.cos(rad);
  let vy = params.v0 * Math.sin(rad);
  let t = 0;
  let maxHeight = y;

  const samples: ProjectileSample[] = [{ t, x, y, vx, vy, speed: Math.hypot(vx, vy) }];

  const deriv = (cvx: number, cvy: number) => {
    const spd = Math.hypot(cvx, cvy);
    return {
      dx: cvx,
      dy: cvy,
      dvx: -k * spd * cvx,
      dvy: -g - k * spd * cvy,
    };
  };

  for (let step = 0; step < maxSteps; step++) {
    const k1 = deriv(vx, vy);
    const k2 = deriv(vx + 0.5 * dt * k1.dvx, vy + 0.5 * dt * k1.dvy);
    const k3 = deriv(vx + 0.5 * dt * k2.dvx, vy + 0.5 * dt * k2.dvy);
    const k4 = deriv(vx + dt * k3.dvx, vy + dt * k3.dvy);

    const nx = x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
    const ny = y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
    const nvx = vx + (dt / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx);
    const nvy = vy + (dt / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy);
    const nt = t + dt;

    if (ny > maxHeight) maxHeight = ny;

    if (ny <= 0 && step > 0) {
      const frac = y / Math.max(1e-6, y - ny);
      const landT = t + frac * dt;
      const landX = x + frac * (nx - x);
      const landVx = vx + frac * (nvx - vx);
      const landVy = vy + frac * (nvy - vy);
      samples.push({
        t: landT,
        x: landX,
        y: 0,
        vx: landVx,
        vy: landVy,
        speed: Math.hypot(landVx, landVy),
      });
      return { samples, range: landX, maxHeight, flightTime: landT };
    }

    x = nx;
    y = ny;
    vx = nvx;
    vy = nvy;
    t = nt;
    samples.push({ t, x, y, vx, vy, speed: Math.hypot(vx, vy) });
  }

  return { samples, range: x, maxHeight, flightTime: t };
}

export function sampleDragTrajectoryAt(
  samples: ProjectileSample[],
  t: number
): ProjectileSample {
  if (samples.length === 0) {
    return { t: 0, x: 0, y: 0, vx: 0, vy: 0, speed: 0 };
  }
  if (t <= samples[0].t) return samples[0];
  const last = samples[samples.length - 1];
  if (t >= last.t) return last;

  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const alpha = (t - a.t) / Math.max(1e-6, b.t - a.t);
  const vx = a.vx + (b.vx - a.vx) * alpha;
  const vy = a.vy + (b.vy - a.vy) * alpha;
  return {
    t,
    x: a.x + (b.x - a.x) * alpha,
    y: a.y + (b.y - a.y) * alpha,
    vx,
    vy,
    speed: Math.hypot(vx, vy),
  };
}

// --- Pendulum RK4 Simulation ---

export interface PendulumParams {
  length: number; // m
  initialAngleDeg: number; // deg
  gravity: number; // m/s^2
  damping: number; // 1/s
  mass: number; // kg
}

export interface PendulumState {
  theta: number; // rad
  omega: number; // rad/s
  t: number; // s
}

export interface PendulumEnergies {
  kinetic: number; // J
  potential: number; // J
  total: number; // J
  speed: number; // m/s
  periodApprox: number; // s
}

export function stepPendulumRK4(
  state: PendulumState,
  params: PendulumParams,
  dt: number
): PendulumState {
  const g = Math.max(0.1, params.gravity);
  const L = Math.max(0.2, params.length);
  const b = Math.max(0, params.damping);

  const deriv = (th: number, om: number) => ({
    dTh: om,
    dOm: -(g / L) * Math.sin(th) - b * om,
  });

  const k1 = deriv(state.theta, state.omega);
  const k2 = deriv(state.theta + 0.5 * dt * k1.dTh, state.omega + 0.5 * dt * k1.dOm);
  const k3 = deriv(state.theta + 0.5 * dt * k2.dTh, state.omega + 0.5 * dt * k2.dOm);
  const k4 = deriv(state.theta + dt * k3.dTh, state.omega + dt * k3.dOm);

  return {
    theta: state.theta + (dt / 6) * (k1.dTh + 2 * k2.dTh + 2 * k3.dTh + k4.dTh),
    omega: state.omega + (dt / 6) * (k1.dOm + 2 * k2.dOm + 2 * k3.dOm + k4.dOm),
    t: state.t + dt,
  };
}

export function computePendulumEnergies(
  state: PendulumState,
  params: PendulumParams
): PendulumEnergies {
  const g = Math.max(0.1, params.gravity);
  const L = Math.max(0.2, params.length);
  const m = Math.max(0.1, params.mass);
  const speed = Math.abs(state.omega * L);
  const kinetic = 0.5 * m * speed * speed;
  const height = L * (1 - Math.cos(state.theta));
  const potential = m * g * height;
  const periodApprox = 2 * Math.PI * Math.sqrt(L / g);

  return {
    kinetic,
    potential,
    total: kinetic + potential,
    speed,
    periodApprox,
  };
}

// --- 3D Gravitational Orbit RK4 Simulation ---

export interface OrbitParams {
  mu: number; // GM gravitational parameter (scaled units)
  initialRadius: number; // orbital radius
  initialSpeed: number; // tangential speed
  inclinationDeg: number; // orbital plane inclination
}

export interface OrbitState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
}

export interface OrbitMetrics {
  radius: number;
  speed: number;
  circularSpeed: number;
  escapeSpeed: number;
  specificEnergy: number;
  eccentricity: number;
  regime: 'Circular' | 'Elíptica' | 'Parabólica' | 'Hiperbólica';
}

export function createInitialOrbitState(params: OrbitParams): OrbitState {
  const incRad = (params.inclinationDeg * Math.PI) / 180;
  return {
    x: params.initialRadius,
    y: 0,
    z: 0,
    vx: 0,
    vy: params.initialSpeed * Math.sin(incRad),
    vz: params.initialSpeed * Math.cos(incRad),
    t: 0,
  };
}

export function stepOrbitRK4(state: OrbitState, mu: number, dt: number): OrbitState {
  const gm = Math.max(1, mu);

  const accel = (x: number, y: number, z: number) => {
    const r2 = x * x + y * y + z * z;
    const r = Math.max(0.6, Math.sqrt(r2));
    const factor = -gm / (r * r * r);
    return { ax: factor * x, ay: factor * y, az: factor * z };
  };

  const a1 = accel(state.x, state.y, state.z);
  const x2 = state.x + 0.5 * dt * state.vx;
  const y2 = state.y + 0.5 * dt * state.vy;
  const z2 = state.z + 0.5 * dt * state.vz;
  const vx2 = state.vx + 0.5 * dt * a1.ax;
  const vy2 = state.vy + 0.5 * dt * a1.ay;
  const vz2 = state.vz + 0.5 * dt * a1.az;

  const a2 = accel(x2, y2, z2);
  const x3 = state.x + 0.5 * dt * vx2;
  const y3 = state.y + 0.5 * dt * vy2;
  const z3 = state.z + 0.5 * dt * vz2;
  const vx3 = state.vx + 0.5 * dt * a2.ax;
  const vy3 = state.vy + 0.5 * dt * a2.ay;
  const vz3 = state.vz + 0.5 * dt * a2.az;

  const a3 = accel(x3, y3, z3);
  const x4 = state.x + dt * vx3;
  const y4 = state.y + dt * vy3;
  const z4 = state.z + dt * vz3;
  const vx4 = state.vx + dt * a3.ax;
  const vy4 = state.vy + dt * a3.ay;
  const vz4 = state.vz + dt * a3.az;

  const a4 = accel(x4, y4, z4);

  return {
    x: state.x + (dt / 6) * (state.vx + 2 * vx2 + 2 * vx3 + vx4),
    y: state.y + (dt / 6) * (state.vy + 2 * vy2 + 2 * vy3 + vy4),
    z: state.z + (dt / 6) * (state.vz + 2 * vz2 + 2 * vz3 + vz4),
    vx: state.vx + (dt / 6) * (a1.ax + 2 * a2.ax + 2 * a3.ax + a4.ax),
    vy: state.vy + (dt / 6) * (a1.ay + 2 * a2.ay + 2 * a3.ay + a4.ay),
    vz: state.vz + (dt / 6) * (a1.az + 2 * a2.az + 2 * a3.az + a4.az),
    t: state.t + dt,
  };
}

export function computeOrbitMetrics(state: OrbitState, mu: number): OrbitMetrics {
  const gm = Math.max(1, mu);
  const radius = Math.max(0.1, Math.hypot(state.x, state.y, state.z));
  const speed = Math.hypot(state.vx, state.vy, state.vz);
  const circularSpeed = Math.sqrt(gm / radius);
  const escapeSpeed = Math.sqrt((2 * gm) / radius);
  const specificEnergy = 0.5 * speed * speed - gm / radius;

  const hx = state.y * state.vz - state.z * state.vy;
  const hy = state.z * state.vx - state.x * state.vz;
  const hz = state.x * state.vy - state.y * state.vx;
  const h2 = hx * hx + hy * hy + hz * hz;

  const eccSquared = Math.max(0, 1 + (2 * specificEnergy * h2) / (gm * gm));
  const eccentricity = Math.sqrt(eccSquared);

  let regime: OrbitMetrics['regime'] = 'Elíptica';
  if (eccentricity < 0.04) regime = 'Circular';
  else if (eccentricity < 0.98) regime = 'Elíptica';
  else if (eccentricity <= 1.03) regime = 'Parabólica';
  else regime = 'Hiperbólica';

  return {
    radius,
    speed,
    circularSpeed,
    escapeSpeed,
    specificEnergy,
    eccentricity,
    regime,
  };
}

// --- 3D Lorentz Force (Electromagnetism) RK4 Simulation ---

export interface LorentzParams {
  chargeOverMass: number; // q/m (C/kg scaled)
  magneticFieldB: number; // By along +Y (T)
  electricFieldE: number; // Ex along +X (V/m)
  vPerp: number; // initial vx (m/s)
  vParallel: number; // initial vy along B (m/s)
}

export interface LorentzState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
}

export interface LorentzMetrics {
  speed: number;
  cyclotronOmega: number;
  larmorRadius: number;
  forceMag: number;
}

export function createInitialLorentzState(params: LorentzParams): LorentzState {
  return {
    x: 0,
    y: 0.8,
    z: 0,
    vx: params.vPerp,
    vy: params.vParallel,
    vz: 0,
    t: 0,
  };
}

/**
 * Integrates a = (q/m) * (E + v x B) where B = (0, By, 0) and E = (Ex, 0, 0).
 */
export function stepLorentzRK4(
  state: LorentzState,
  params: LorentzParams,
  dt: number
): LorentzState {
  const qm = params.chargeOverMass;
  const By = params.magneticFieldB;
  const Ex = params.electricFieldE;

  const accel = (vx: number, _vy: number, vz: number) => ({
    // v x (0, By, 0) = (-vz * By, 0, vx * By)
    ax: qm * (Ex - vz * By),
    ay: 0,
    az: qm * (vx * By),
  });

  const a1 = accel(state.vx, state.vy, state.vz);
  const vx2 = state.vx + 0.5 * dt * a1.ax;
  const vy2 = state.vy + 0.5 * dt * a1.ay;
  const vz2 = state.vz + 0.5 * dt * a1.az;

  const a2 = accel(vx2, vy2, vz2);
  const vx3 = state.vx + 0.5 * dt * a2.ax;
  const vy3 = state.vy + 0.5 * dt * a2.ay;
  const vz3 = state.vz + 0.5 * dt * a2.az;

  const a3 = accel(vx3, vy3, vz3);
  const vx4 = state.vx + dt * a3.ax;
  const vy4 = state.vy + dt * a3.ay;
  const vz4 = state.vz + dt * a3.az;

  const a4 = accel(vx4, vy4, vz4);

  return {
    x: state.x + (dt / 6) * (state.vx + 2 * vx2 + 2 * vx3 + vx4),
    y: state.y + (dt / 6) * (state.vy + 2 * vy2 + 2 * vy3 + vy4),
    z: state.z + (dt / 6) * (state.vz + 2 * vz2 + 2 * vz3 + vz4),
    vx: state.vx + (dt / 6) * (a1.ax + 2 * a2.ax + 2 * a3.ax + a4.ax),
    vy: state.vy + (dt / 6) * (a1.ay + 2 * a2.ay + 2 * a3.ay + a4.ay),
    vz: state.vz + (dt / 6) * (a1.az + 2 * a2.az + 2 * a3.az + a4.az),
    t: state.t + dt,
  };
}

export function computeLorentzMetrics(
  state: LorentzState,
  params: LorentzParams
): LorentzMetrics {
  const speed = Math.hypot(state.vx, state.vy, state.vz);
  const vPerp = Math.hypot(state.vx, state.vz);
  const omega = Math.abs(params.chargeOverMass * params.magneticFieldB);
  const larmorRadius = omega > 1e-4 ? vPerp / omega : 0;
  const fx = params.chargeOverMass * (params.electricFieldE - state.vz * params.magneticFieldB);
  const fz = params.chargeOverMass * (state.vx * params.magneticFieldB);
  return {
    speed,
    cyclotronOmega: omega,
    larmorRadius,
    forceMag: Math.hypot(fx, fz),
  };
}

// --- 3D Standing Waves & Twin-Source Interference ---

export interface WaveParams {
  modeN: number; // harmonic mode X (1..5)
  modeM: number; // harmonic mode Z (1..5)
  amplitude: number; // m
  frequency: number; // Hz
  interference: number; // 0 = standing membrane, 1 = twin-source interference
}

export function computeWaveHeight(
  u: number, // normalized 0..1 along X
  v: number, // normalized 0..1 along Z
  t: number,
  params: WaveParams
): number {
  const omega = 2 * Math.PI * params.frequency;
  if (params.interference >= 0.5) {
    // Two coherent point sources at (0.35, 0.5) and (0.65, 0.5)
    const r1 = Math.hypot(u - 0.35, v - 0.5);
    const r2 = Math.hypot(u - 0.65, v - 0.5);
    const k = 2 * Math.PI * (params.modeN + 2);
    const w1 = Math.sin(k * r1 - omega * t) / (1 + 2.2 * r1);
    const w2 = Math.sin(k * r2 - omega * t) / (1 + 2.2 * r2);
    return params.amplitude * 0.72 * (w1 + w2);
  }
  return (
    params.amplitude *
    Math.sin(params.modeN * Math.PI * u) *
    Math.sin(params.modeM * Math.PI * v) *
    Math.cos(omega * t)
  );
}

// --- 3D Thermodynamics (Ideal Gas Cylinder & P-V Diagram) ---

export interface ThermoParams {
  volumeL: number; // liters (1.0 .. 8.0)
  temperatureK: number; // Kelvin (200 .. 800)
  moles: number; // mol (0.5 .. 3.0)
  processMode: number; // 0 = Isotérmico, 1 = Adiabático (gamma = 5/3 monoatomic)
}

export interface ThermoMetrics {
  pressureKPa: number;
  internalEnergyKJ: number;
  vRms: number; // m/s (assuming He/Ne-like molar mass 0.028 kg/mol)
  effectiveTempK: number;
}

const GAS_R = 8.314462618; // J/(mol·K)

export function computeThermoMetrics(params: ThermoParams): ThermoMetrics {
  const vL = Math.max(0.5, params.volumeL);
  const vM3 = vL * 1e-3;
  const n = Math.max(0.1, params.moles);
  const refV = 4.0;
  const gamma = 5 / 3;
  const isAdiabatic = params.processMode >= 0.5;
  const effectiveTempK = isAdiabatic
    ? Math.max(120, Math.min(1800, params.temperatureK * Math.pow(refV / vL, gamma - 1)))
    : Math.max(120, params.temperatureK);

  const pressurePa = (n * GAS_R * effectiveTempK) / vM3;
  const pressureKPa = pressurePa / 1000;
  const internalEnergyKJ = (1.5 * n * GAS_R * effectiveTempK) / 1000;
  const molarMass = 0.028; // kg/mol (N2-like)
  const vRms = Math.sqrt((3 * GAS_R * effectiveTempK) / molarMass);

  return {
    pressureKPa,
    internalEnergyKJ,
    vRms,
    effectiveTempK,
  };
}

export function sampleThermoPVCurve(params: ThermoParams, steps = 28): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  const vMin = 1.0;
  const vMax = 8.0;
  for (let i = 0; i <= steps; i++) {
    const vL = vMin + ((vMax - vMin) * i) / steps;
    const m = computeThermoMetrics({ ...params, volumeL: vL });
    pts.push({ x: vL, y: m.pressureKPa });
  }
  return pts;
}

// --- 3D Geometric Optics (Thin Lens Bench & Principal Rays) ---

export interface OpticsParams {
  objectDist: number; // s (cm, 6 .. 45)
  focalLength: number; // f (cm, -25 .. +25, avoids 0)
  objectHeight: number; // ho (cm, 1.5 .. 6.0)
  lensIndex: number; // refractive index n (1.3 .. 1.9)
}

export interface OpticsMetrics {
  imageDist: number; // s' (cm, positive = real on right, negative = virtual on left)
  magnification: number; // m = -s'/s
  imageHeight: number; // hi = m * ho
  isReal: boolean;
  isConverging: boolean;
  isAtInfinity: boolean;
}

export function computeOpticsMetrics(params: OpticsParams): OpticsMetrics {
  const s = Math.max(4, params.objectDist);
  const f = Math.abs(params.focalLength) < 1.5 ? (params.focalLength >= 0 ? 1.5 : -1.5) : params.focalLength;
  const denom = 1 / f - 1 / s;
  const isConverging = f > 0;
  if (Math.abs(denom) < 1e-4) {
    return {
      imageDist: 999,
      magnification: -99,
      imageHeight: -params.objectHeight * 99,
      isReal: true,
      isConverging,
      isAtInfinity: true,
    };
  }
  const sPrime = 1 / denom;
  const m = -sPrime / s;
  return {
    imageDist: sPrime,
    magnification: m,
    imageHeight: m * params.objectHeight,
    isReal: sPrime > 0,
    isConverging,
    isAtInfinity: false,
  };
}

