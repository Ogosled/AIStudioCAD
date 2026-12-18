import {
  computeProjectileMetrics,
  generateProjectileTrajectory,
  simulateProjectileWithDrag,
} from './kinematics';

/**
 * Pure math engine for Chapter 2 interactive labs:
 * 1. Synchronized x(t), v(t), a(t) calculus relationship (derivative & integral area)
 * 2. Ideal vacuum parabola vs. RK4 quadratic drag + optimal launch angle solver
 * 3. Analytical terminal velocity profile v(t) = v_T tanh(g t / v_T)
 */

export interface RectilinearInput {
  x0: number;
  v0: number;
  a: number;
  tMax: number;
  tCursor: number;
}

export interface RectilinearSample {
  t: number;
  x: number;
  v: number;
  a: number;
}

export interface RectilinearResult {
  samples: RectilinearSample[];
  cursor: RectilinearSample;
  displacement: number;
  turningTime: number | null;
  xMin: number;
  xMax: number;
  vMin: number;
  vMax: number;
}

export function computeRectilinearKinematics(input: RectilinearInput): RectilinearResult {
  const tMax = Math.max(1, input.tMax);
  const tCursor = Math.max(0, Math.min(tMax, input.tCursor));
  const steps = 60;
  const samples: RectilinearSample[] = [];

  let xMin = Infinity;
  let xMax = -Infinity;
  let vMin = Infinity;
  let vMax = -Infinity;

  for (let i = 0; i <= steps; i++) {
    const t = (tMax * i) / steps;
    const v = input.v0 + input.a * t;
    const x = input.x0 + input.v0 * t + 0.5 * input.a * t * t;
    samples.push({ t, x, v, a: input.a });
    if (x < xMin) xMin = x;
    if (x > xMax) xMax = x;
    if (v < vMin) vMin = v;
    if (v > vMax) vMax = v;
  }

  const cursorV = input.v0 + input.a * tCursor;
  const cursorX = input.x0 + input.v0 * tCursor + 0.5 * input.a * tCursor * tCursor;
  const displacement = cursorX - input.x0;

  let turningTime: number | null = null;
  if (Math.abs(input.a) > 1e-6) {
    const tZero = -input.v0 / input.a;
    if (tZero > 1e-4 && tZero < tMax - 1e-4) {
      turningTime = tZero;
    }
  }

  return {
    samples,
    cursor: { t: tCursor, x: cursorX, v: cursorV, a: input.a },
    displacement,
    turningTime,
    xMin: Math.min(xMin, 0),
    xMax: Math.max(xMax, 1),
    vMin: Math.min(vMin, 0),
    vMax: Math.max(vMax, 1),
  };
}

export interface ProjectileDragCompareInput {
  v0: number;
  angleDeg: number;
  dragK: number; // 1/m, k = rho * Cd * A / (2m)
  g?: number;
}

export interface ProjectileDragCompareResult {
  vacuumPoints: { x: number; y: number }[];
  dragPoints: { x: number; y: number }[];
  vacuumRange: number;
  dragRange: number;
  vacuumMaxH: number;
  dragMaxH: number;
  rangeLossPercent: number;
  optimalAngleDeg: number;
  optimalRange: number;
  apexRatioX: number; // x_apex / dragRange (0.5 in vacuum, >0.5 with drag)
}

export function compareProjectileVacuumVsDrag(
  input: ProjectileDragCompareInput
): ProjectileDragCompareResult {
  const g = input.g ?? 9.81;
  const v0 = Math.max(5, input.v0);
  const angleDeg = Math.max(5, Math.min(85, input.angleDeg));
  const dragK = Math.max(0, input.dragK);

  const baseParams = { v0, angleDeg, gravity: g, initialHeight: 0, dragCoeff: dragK };
  const vacMetrics = computeProjectileMetrics(baseParams);
  const vacSamples = generateProjectileTrajectory(baseParams, 48);
  const dragSim = simulateProjectileWithDrag(baseParams, 0.015);

  // Downsample drag trajectory cleanly for SVG rendering
  const stride = Math.max(1, Math.floor(dragSim.samples.length / 64));
  const dragPoints: { x: number; y: number }[] = [];
  let apexX = 0;
  let apexY = -1;
  for (let i = 0; i < dragSim.samples.length; i++) {
    const s = dragSim.samples[i];
    if (s.y > apexY) {
      apexY = s.y;
      apexX = s.x;
    }
    if (i % stride === 0 || i === dragSim.samples.length - 1) {
      dragPoints.push({ x: s.x, y: Math.max(0, s.y) });
    }
  }

  // Find optimal angle in [15°, 46°] for current (v0, dragK)
  let bestAngle = 45;
  let bestRange = vacMetrics.range;
  if (dragK > 1e-5) {
    bestRange = -1;
    for (let deg = 18; deg <= 45; deg += 1.5) {
      const sim = simulateProjectileWithDrag(
        { v0, angleDeg: deg, gravity: g, initialHeight: 0, dragCoeff: dragK },
        0.025
      );
      if (sim.range > bestRange) {
        bestRange = sim.range;
        bestAngle = deg;
      }
    }
    // Fine 0.5° refinement around coarse optimum
    for (let deg = Math.max(15, bestAngle - 1.5); deg <= Math.min(45, bestAngle + 1.5); deg += 0.5) {
      const sim = simulateProjectileWithDrag(
        { v0, angleDeg: deg, gravity: g, initialHeight: 0, dragCoeff: dragK },
        0.02
      );
      if (sim.range > bestRange) {
        bestRange = sim.range;
        bestAngle = deg;
      }
    }
  }

  const rangeLossPercent =
    vacMetrics.range > 1e-6 ? Math.max(0, ((vacMetrics.range - dragSim.range) / vacMetrics.range) * 100) : 0;

  return {
    vacuumPoints: vacSamples.map((p) => ({ x: p.x, y: Math.max(0, p.y) })),
    dragPoints,
    vacuumRange: vacMetrics.range,
    dragRange: dragSim.range,
    vacuumMaxH: vacMetrics.maxHeight,
    dragMaxH: dragSim.maxHeight,
    rangeLossPercent,
    optimalAngleDeg: Number(bestAngle.toFixed(1)),
    optimalRange: bestRange,
    apexRatioX: dragSim.range > 1e-6 ? apexX / dragSim.range : 0.5,
  };
}

export interface TerminalVelocityInput {
  massKg: number;
  radiusCm: number;
  dragCd: number;
  airDensity?: number;
  g?: number;
  tMax?: number;
}

export interface TerminalVelocitySample {
  t: number;
  vDrag: number;
  vVacuum: number;
  yDrag: number;
}

export interface TerminalVelocityResult {
  areaM2: number;
  cQuad: number; // 0.5 * rho * Cd * A (kg/m)
  terminalSpeed: number; // v_T = sqrt(mg / c)
  tauSeconds: number; // tau = v_T / g
  timeTo95Percent: number; // tau * atanh(0.95)
  samples: TerminalVelocitySample[];
}

export function computeTerminalVelocityProfile(
  input: TerminalVelocityInput
): TerminalVelocityResult {
  const rho = input.airDensity ?? 1.225; // kg/m^3 sea level 15 °C
  const g = input.g ?? 9.81;
  const m = Math.max(1e-5, input.massKg);
  const rM = Math.max(0.0005, input.radiusCm / 100);
  const cd = Math.max(0.05, input.dragCd);

  const areaM2 = Math.PI * rM * rM;
  const cQuad = 0.5 * rho * cd * areaM2;
  const terminalSpeed = Math.sqrt((m * g) / cQuad);
  const tauSeconds = terminalSpeed / g;
  const timeTo95Percent = tauSeconds * Math.atanh(0.95);

  const tMax = input.tMax ?? Math.max(2, Math.min(25, tauSeconds * 4.2));
  const steps = 60;
  const samples: TerminalVelocitySample[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (tMax * i) / steps;
    const u = t / tauSeconds;
    const vDrag = terminalSpeed * Math.tanh(u);
    const vVacuum = g * t;
    // Numerically stable ln(cosh(u)) = u + ln((1 + e^(-2u))/2)
    const lnCosh = u > 12 ? u - Math.LN2 : Math.log(Math.cosh(u));
    const yDrag = ((terminalSpeed * terminalSpeed) / g) * lnCosh;
    samples.push({ t, vDrag, vVacuum, yDrag });
  }

  return {
    areaM2,
    cQuad,
    terminalSpeed,
    tauSeconds,
    timeTo95Percent,
    samples,
  };
}
