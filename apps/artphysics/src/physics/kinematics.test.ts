import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeLorentzMetrics,
  computeOpticsMetrics,
  computeOrbitMetrics,
  computePendulumEnergies,
  computeProjectileMetrics,
  computeThermoMetrics,
  computeWaveHeight,
  createInitialLorentzState,
  createInitialOrbitState,
  sampleThermoPVCurve,
  simulateProjectileWithDrag,
  stepLorentzRK4,
  stepOrbitRK4,
  stepPendulumRK4,
} from './kinematics.ts';
import {
  analyzeTrackedPoints,
  applyHomography,
  computeHomography,
  computeMetersPerPixel,
  exportTrackerCSV,
  exportTrackerLaTeX,
  fitCurveModel,
  fitQuadraticVertical,
} from './tracker.ts';
import {
  evaluateProblemAnswer,
  generateProblemVariant,
  PHYSICS_PROBLEMS,
  THEORY_MODULES,
  THEORY_PARTS,
} from './curriculum.ts';
import {
  convertUnitValue,
  parseDimensionalAnswer,
  PHYSICAL_CONSTANTS,
} from './constants.ts';
import { findObjectCentroidInPatch, sampleColorSignature } from './vision.ts';
import { formatEnergy, formatLength, formatSpeed } from './units.ts';

test('Projectile range, apex, and quadratic aerodynamic drag comparison', () => {
  const ideal = computeProjectileMetrics({
    v0: 20,
    angleDeg: 45,
    gravity: 9.81,
    initialHeight: 0,
  });
  assert.ok(Math.abs(ideal.range - 40.7747) < 0.02);
  assert.ok(Math.abs(ideal.maxHeight - 10.1937) < 0.02);

  const withDrag = simulateProjectileWithDrag({
    v0: 20,
    angleDeg: 45,
    gravity: 9.81,
    initialHeight: 0,
    dragCoeff: 0.04,
  });
  assert.ok(withDrag.range < ideal.range * 0.8, 'Aerodynamic drag must meaningfully shorten range');
  assert.ok(withDrag.maxHeight < ideal.maxHeight, 'Aerodynamic drag must lower apex');
  assert.ok(withDrag.samples.length > 20);
});

test('Undamped pendulum RK4 conserves mechanical energy within 0.1%', () => {
  const params = {
    length: 2.0,
    initialAngleDeg: 45,
    gravity: 9.81,
    damping: 0,
    mass: 1.5,
  };
  let state = { theta: (45 * Math.PI) / 180, omega: 0, t: 0 };
  const initialE = computePendulumEnergies(state, params).total;

  for (let i = 0; i < 400; i++) {
    state = stepPendulumRK4(state, params, 0.01);
  }
  const finalE = computePendulumEnergies(state, params).total;
  assert.ok(Math.abs(finalE - initialE) / initialE < 0.001);
});

test('Circular gravitational orbit preserves radius and eccentricity near zero', () => {
  const mu = 400;
  const r0 = 10;
  const vc = Math.sqrt(mu / r0);
  const params = { mu, initialRadius: r0, initialSpeed: vc, inclinationDeg: 15 };
  let state = createInitialOrbitState(params);

  for (let i = 0; i < 300; i++) {
    state = stepOrbitRK4(state, mu, 0.02);
  }
  const metrics = computeOrbitMetrics(state, mu);
  assert.ok(Math.abs(metrics.radius - r0) < 0.05);
  assert.ok(metrics.eccentricity < 0.01);
  assert.equal(metrics.regime, 'Circular');
});

test('Lorentz pure magnetic field preserves kinetic speed and matches exact Larmor radius', () => {
  const params = {
    chargeOverMass: 2.0,
    magneticFieldB: 1.5,
    electricFieldE: 0,
    vPerp: 6.0,
    vParallel: 1.0,
  };
  let state = createInitialLorentzState(params);
  const initialSpeed = Math.hypot(state.vx, state.vy, state.vz);

  for (let i = 0; i < 200; i++) {
    state = stepLorentzRK4(state, params, 0.01);
  }
  const m = computeLorentzMetrics(state, params);
  assert.ok(Math.abs(m.speed - initialSpeed) < 0.01, 'Magnetic force does zero work');
  assert.ok(Math.abs(m.larmorRadius - 2.0) < 0.02, 'r_L = v_perp / ((q/m)*B) = 6 / 3 = 2.0');
});

test('3D wave standing mode vanishes at boundary nodes and responds in twin-source mode', () => {
  const standing = { modeN: 2, modeM: 3, amplitude: 1.2, frequency: 1.0, interference: 0 };
  assert.ok(Math.abs(computeWaveHeight(0, 0.5, 0, standing)) < 1e-9);
  assert.ok(Math.abs(computeWaveHeight(0.5, 0.5, 0, standing)) < 1e-9);
  assert.ok(Math.abs(computeWaveHeight(0.25, 0.5, 0, standing)) > 0.5);

  const interf = { ...standing, interference: 1 };
  const hCenter = computeWaveHeight(0.5, 0.5, 0.1, interf);
  assert.ok(Number.isFinite(hCenter));
});

test('4-point homography recovers exact metric coordinates under perspective distortion', () => {
  const src: [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }] = [
    { x: 180, y: 120 },
    { x: 520, y: 145 },
    { x: 640, y: 420 },
    { x: 100, y: 400 },
  ];
  const dst: [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }] = [
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 1, y: 0 },
    { x: 0, y: 0 },
  ];
  const H = computeHomography(src, dst);
  assert.ok(H !== null);
  for (let i = 0; i < 4; i++) {
    const mapped = applyHomography(H!, src[i]);
    assert.ok(Math.abs(mapped.x - dst[i].x) < 1e-5);
    assert.ok(Math.abs(mapped.y - dst[i].y) < 1e-5);
  }
});

test('Tracker recovers g, uncertainties, rotated axes, and exports CSV/LaTeX', () => {
  const scale = computeMetersPerPixel({ x: 100, y: 400 }, { x: 300, y: 400 }, 1.0);
  assert.equal(scale, 0.005);

  const origin = { x: 100, y: 400 };
  const raw = [];
  for (let i = 0; i <= 8; i++) {
    const t = i * 0.08;
    const xM = 3.0 * t;
    const yM = 4.0 * t - 0.5 * 9.81 * t * t;
    raw.push({ id: `p${i}`, t, px: origin.x + xM / scale, py: origin.y - yM / scale });
  }

  const summary = analyzeTrackedPoints(raw, origin, scale, {
    sigmaPx: 1.5,
    fps: 12.5,
    fitModel: 'quadratic',
  });
  assert.ok(summary.fit.valid);
  assert.ok(Math.abs(summary.fit.estimatedG - 9.81) < 0.02);
  assert.ok(summary.fit.uncertaintyG > 0);
  assert.ok(summary.points[0].sigmaY > 0);

  // Tilted 90-degree axis rotates +y into +x
  const tilted = analyzeTrackedPoints(
    [{ id: 't0', t: 0, px: origin.x, py: origin.y - 200 }],
    origin,
    scale,
    { axisAngleDeg: 90 }
  );
  assert.ok(Math.abs(tilted.points[0].x - 1.0) < 1e-4);
  assert.ok(Math.abs(tilted.points[0].y) < 1e-4);

  const csv = exportTrackerCSV(summary.points);
  assert.ok(csv.includes('sigma_y_m'));
  const tex = exportTrackerLaTeX('Prueba', summary, 12.5, scale);
  assert.ok(tex.includes('\\documentclass'));
});

test('Multi-model curve fitting recovers linear, sinusoidal, and exponential parameters', () => {
  const linSamples = [0, 1, 2, 3, 4].map((t) => ({ t, y: 0.5 + 2.4 * t }));
  const linFit = fitCurveModel(linSamples, 'linear');
  assert.ok(linFit.valid);
  assert.ok(Math.abs(linFit.primaryMetricValue - 2.4) < 0.01);
  assert.ok(linFit.rSquared > 0.999);

  const sinSamples = Array.from({ length: 18 }, (_, i) => {
    const t = i * 0.1;
    return { t, y: 1.0 + 0.8 * Math.sin(4.0 * t + 0.3) };
  });
  const sinFit = fitCurveModel(sinSamples, 'sinusoidal');
  assert.ok(sinFit.valid);
  assert.ok(sinFit.rSquared > 0.98);

  const expSamples = Array.from({ length: 12 }, (_, i) => {
    const t = i * 0.15;
    return { t, y: 0.2 + 2.0 * Math.exp(-1.5 * t) };
  });
  const expFit = fitCurveModel(expSamples, 'exponential');
  assert.ok(expFit.valid);
  assert.ok(expFit.rSquared > 0.99);
});

test('Color-centroid vision tracker locates colored object accurately inside RGBA frame', () => {
  const width = 100;
  const height = 100;
  const data = new Uint8ClampedArray(width * height * 4);
  // Dark background
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 20;
    data[i * 4 + 1] = 24;
    data[i * 4 + 2] = 32;
    data[i * 4 + 3] = 255;
  }
  // Bright amber disc centered at (62, 44), radius 7
  for (let y = 34; y <= 54; y++) {
    for (let x = 52; x <= 72; x++) {
      if ((x - 62) ** 2 + (y - 44) ** 2 <= 49) {
        const idx = (y * width + x) * 4;
        data[idx] = 245;
        data[idx + 1] = 165;
        data[idx + 2] = 25;
      }
    }
  }
  const sig = sampleColorSignature(data, width, height, 62, 44, 4);
  const match = findObjectCentroidInPatch(
    data,
    width,
    height,
    sig,
    { cx: 55, cy: 40, radius: 25 },
    65
  );
  assert.ok(match.confidence > 0.5);
  assert.ok(Math.abs(match.x - 62) < 0.8);
  assert.ok(Math.abs(match.y - 44) < 0.8);
});

test('Randomized problem variants recalculate exact answers and units format SI/CGS accurately', () => {
  const base = PHYSICS_PROBLEMS.find((p) => p.id === 'prob-proj-range')!;
  const v1 = generateProblemVariant(base, 1);
  const v2 = generateProblemVariant(base, 2);
  assert.notEqual(v1.prompt, base.prompt);
  assert.notEqual(v1.expectedValue, v2.expectedValue);

  const evalRes = evaluateProblemAnswer(v1, String(v1.expectedValue));
  assert.equal(evalRes.correct, true);

  const fLen = formatLength(1.25, 'CGS', 2);
  assert.equal(fLen.unit, 'cm');
  assert.equal(fLen.value, '125.0');
  assert.equal(formatSpeed(2.0, 'SI', 1).unit, 'm/s');
  assert.equal(formatEnergy(1.5, 'CGS', 1).unit, 'Merg');
});

test('Quadratic regression guards against insufficient samples', () => {
  const res = fitQuadraticVertical([
    { t: 0, y: 1 },
    { t: 1, y: 2 },
  ]);
  assert.equal(res.valid, false);
});

test('Resnick/Serway 6-part curriculum and expanded problem bank stay consistent', () => {
  assert.equal(THEORY_PARTS.length, 6);
  assert.equal(THEORY_MODULES.length, 18);
  assert.ok(THEORY_MODULES.length <= 30, 'Must fit under Firestore completedTopics <= 30 cap');

  const partIds = new Set(THEORY_PARTS.map((p) => p.id));
  const moduleIds = new Set<string>();
  for (const mod of THEORY_MODULES) {
    assert.ok(partIds.has(mod.partId), `Unknown partId ${mod.partId}`);
    assert.ok(!moduleIds.has(mod.id), `Duplicate moduleId ${mod.id}`);
    assert.ok(mod.subtopics.length >= 3);
    assert.ok(mod.formulas.length >= 4);
    moduleIds.add(mod.id);
  }

  assert.equal(PHYSICS_PROBLEMS.length, 18);
  const coveredModules = new Set<string>();
  for (const prob of PHYSICS_PROBLEMS) {
    assert.ok(moduleIds.has(prob.moduleId), `Problem ${prob.id} references unknown module ${prob.moduleId}`);
    assert.equal(prob.hints.length, 3, `Problem ${prob.id} must have 3 progressive hints`);
    coveredModules.add(prob.moduleId);
    if (prob.parameterizable) {
      const variant = generateProblemVariant(prob, 3);
      assert.ok(typeof variant.expectedValue === 'number' && Number.isFinite(variant.expectedValue));
      assert.equal(evaluateProblemAnswer(variant, String(variant.expectedValue)).correct, true);
    }
  }
  assert.equal(coveredModules.size, 18, 'Every chapter must have a linked problem');
  for (const mod of THEORY_MODULES) {
    for (const pre of mod.prerequisites) {
      assert.ok(moduleIds.has(pre), `Unknown prerequisite ${pre} in ${mod.id}`);
    }
  }
});

test('Thermodynamics ideal gas isothermal and adiabatic models obey PV=nRT and TV^(gamma-1)=const', () => {
  const iso = computeThermoMetrics({
    volumeL: 4.0,
    temperatureK: 300,
    moles: 1.0,
    processMode: 0,
  });
  // P = nRT/V = 1 * 8.31446 * 300 / 0.004 = 623.58 kPa
  assert.ok(Math.abs(iso.pressureKPa - 623.58) < 0.2);
  assert.equal(iso.effectiveTempK, 300);

  // Compressing adiabatically raises temperature above base 300 K
  const adiab = computeThermoMetrics({
    volumeL: 2.0,
    temperatureK: 300,
    moles: 1.0,
    processMode: 1,
  });
  assert.ok(adiab.effectiveTempK > 470, 'Adiabatic compression must heat monoatomic gas');
  assert.ok(adiab.pressureKPa > iso.pressureKPa * 2);

  const curve = sampleThermoPVCurve({ volumeL: 4, temperatureK: 300, moles: 1, processMode: 0 }, 10);
  assert.equal(curve.length, 11);
  assert.ok(curve[0].y > curve[10].y, 'Pressure decreases as volume increases');
});

test('Geometric optics thin lens equation computes real, virtual, and diverging images accurately', () => {
  // Converging lens: f = 10 cm, s = 20 cm -> s' = 20 cm, m = -1 (real, inverted)
  const realImg = computeOpticsMetrics({
    objectDist: 20,
    focalLength: 10,
    objectHeight: 4,
    lensIndex: 1.5,
  });
  assert.ok(Math.abs(realImg.imageDist - 20) < 1e-4);
  assert.ok(Math.abs(realImg.magnification + 1) < 1e-4);
  assert.equal(realImg.isReal, true);
  assert.equal(realImg.isConverging, true);

  // Inside focus: f = 10 cm, s = 5 cm -> s' = -10 cm, m = +2 (virtual, upright)
  const virtImg = computeOpticsMetrics({
    objectDist: 5,
    focalLength: 10,
    objectHeight: 4,
    lensIndex: 1.5,
  });
  assert.ok(Math.abs(virtImg.imageDist + 10) < 1e-4);
  assert.ok(Math.abs(virtImg.magnification - 2) < 1e-4);
  assert.equal(virtImg.isReal, false);

  // Diverging lens: f = -10 cm, s = 10 cm -> s' = -5 cm (virtual, diminished)
  const divImg = computeOpticsMetrics({
    objectDist: 10,
    focalLength: -10,
    objectHeight: 4,
    lensIndex: 1.5,
  });
  assert.ok(Math.abs(divImg.imageDist + 5) < 1e-4);
  assert.equal(divImg.isConverging, false);
  assert.equal(divImg.isReal, false);
});

test('Unit converter and dimensional problem answer evaluator handle unit equivalence and mismatches', () => {
  assert.ok(PHYSICAL_CONSTANTS.length >= 10);
  assert.ok(Math.abs((convertUnitValue(100, 'C', 'K') ?? 0) - 373.15) < 1e-6);
  assert.ok(Math.abs((convertUnitValue(1, 'atm', 'kPa') ?? 0) - 101.325) < 1e-4);

  const cmParsed = parseDimensionalAnswer('4077 cm', 'm');
  assert.ok(cmParsed !== null);
  assert.equal(cmParsed.dimensionMismatch, false);
  assert.ok(Math.abs((cmParsed.convertedValue ?? 0) - 40.77) < 1e-4);

  const mismatch = parseDimensionalAnswer('40.77 s', 'm');
  assert.ok(mismatch !== null);
  assert.equal(mismatch.dimensionMismatch, true);
  assert.equal(mismatch.convertedValue, null);

  const projProblem = PHYSICS_PROBLEMS.find((p) => p.id === 'prob-proj-range')!;
  const resCm = evaluateProblemAnswer(projProblem, '4077 cm');
  assert.equal(resCm.correct, true);
  const resWrongUnit = evaluateProblemAnswer(projProblem, '40.77 s');
  assert.equal(resWrongUnit.correct, false);
});

