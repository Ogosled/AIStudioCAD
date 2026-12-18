import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCarnotEngine,
  computeCollision1D,
  computeDampedOscillator,
  computeDecibelLevel,
  computeDopplerShift,
  computeDoubleSlitPattern,
  computeEnergyTrack,
  computeFaradayCoil,
  computeGaussSphere,
  computeIdealGasProcess,
  computeKeplerOrbit,
  computeLinearVsQuadFit,
  computeLorentzCyclotron,
  computePhotoelectric,
  computeRelativity,
  computeSnellRefraction,
  computeStandingWaveMode,
} from './chaptersMath';

test('Cap. 04 — conservation of mechanical energy with zero friction and stopping under high friction', () => {
  const ideal = computeEnergyTrack(2.0, 3.0, 0);
  assert.equal(ideal.reachesEnd, true);
  assert.equal(ideal.stopX, null);
  for (const p of ideal.points) {
    assert.ok(Math.abs(p.Emech - ideal.initialEnergy) < 1e-6);
  }

  const highFriction = computeEnergyTrack(2.0, 0.0, 0.55);
  assert.equal(highFriction.reachesEnd, false);
  assert.ok(highFriction.stopX !== null && highFriction.stopX < 12);
});

test('Cap. 05 — 1D collision conserves linear momentum for all restitution values and energy when e=1', () => {
  const elastic = computeCollision1D(2.0, 2.0, 6.0, 0.0, 1.0);
  assert.equal(elastic.regime, 'elástica');
  assert.ok(Math.abs(elastic.v1Final) < 1e-9);
  assert.ok(Math.abs(elastic.v2Final - 6.0) < 1e-9);
  assert.ok(Math.abs(elastic.deltaK) < 1e-9);

  const plastic = computeCollision1D(2.0, 4.0, 6.0, 0.0, 0.0);
  assert.equal(plastic.regime, 'totalmente inelástica');
  assert.ok(Math.abs(plastic.v1Final - 2.0) < 1e-9);
  assert.ok(Math.abs(plastic.v2Final - 2.0) < 1e-9);
  assert.ok(Math.abs(plastic.pInitial - plastic.pFinal) < 1e-9);
  assert.ok(Math.abs(plastic.energyLossPercent - (200 / 3)) < 1e-6);
});

test('Cap. 06 — Kepler orbit classification across circular, elliptical, parabolic and hyperbolic launch speeds', () => {
  const circ = computeKeplerOrbit(1.0);
  assert.equal(circ.type, 'circular');
  assert.ok(circ.eccentricity < 1e-6);
  assert.ok(circ.period !== null && Math.abs(circ.period - 2 * Math.PI) < 1e-6);

  const ell = computeKeplerOrbit(1.2);
  assert.equal(ell.type, 'elíptica');
  assert.ok(ell.specificEnergy < 0);

  const parab = computeKeplerOrbit(Math.SQRT2);
  assert.equal(parab.type, 'parabólica');
  assert.ok(Math.abs(parab.specificEnergy) < 1e-6);

  const hyp = computeKeplerOrbit(1.6);
  assert.equal(hyp.type, 'hiperbólica');
  assert.ok(hyp.specificEnergy > 0);
});

test('Cap. 07 — damped oscillator transitions cleanly across underdamped, critical and overdamped regimes', () => {
  const under = computeDampedOscillator(3.0, 0.2);
  assert.equal(under.regime, 'subamortiguado');
  assert.ok(under.omegaD !== null && under.omegaD < 3.0);

  const crit = computeDampedOscillator(3.0, 1.0);
  assert.equal(crit.regime, 'crítico');
  assert.ok(crit.samples.every((s) => s.x >= -1e-6));

  const over = computeDampedOscillator(3.0, 1.6);
  assert.equal(over.regime, 'sobreamortiguado');
  assert.ok(over.samples[0].x === 1 && Math.abs(over.samples[0].v) < 1e-9);
});

test('Cap. 08 — standing wave harmonics satisfy f_n = n v / (2L) and have n+1 nodes', () => {
  const m3 = computeStandingWaveMode(1.5, 90, 0.01, 3);
  assert.ok(Math.abs(m3.waveSpeed - Math.sqrt(9000)) < 1e-6);
  assert.ok(Math.abs(m3.wavelength - 1.0) < 1e-6);
  assert.equal(m3.nodes.length, 4);
  assert.ok(Math.abs(m3.frequency - 3 * m3.fundamentalFrequency) < 1e-6);
});

test('Cap. 09 — Doppler shift matches exact subsonic formula and Mach cone when supersonic', () => {
  const sub = computeDopplerShift(500, 34, 340);
  assert.equal(sub.isSupersonic, false);
  assert.ok(sub.fApproaching !== null && Math.abs(sub.fApproaching - 555.555555) < 1e-3);

  const sup = computeDopplerShift(500, 680, 340);
  assert.equal(sup.isSupersonic, true);
  assert.equal(sup.fApproaching, null);
  assert.ok(sup.machHalfAngleDeg !== null && Math.abs(sup.machHalfAngleDeg - 30) < 1e-6);

  assert.ok(Math.abs(computeDecibelLevel(1e-6) - 60) < 1e-6);
});

test('Cap. 10 — ideal gas First Law satisfies Q = dU + W across all 4 thermodynamic processes', () => {
  const processes = ['isobárico', 'isocórico', 'isotérmico', 'adiabático'] as const;
  for (const proc of processes) {
    const res = computeIdealGasProcess(proc, 1.0, 300, 10, 2.0, 5 / 3);
    assert.ok(Math.abs(res.heatQJ - (res.deltaUJ + res.workJ)) < 1e-4);
  }
  const iso = computeIdealGasProcess('isotérmico', 1.0, 300, 10, 2.0);
  assert.ok(Math.abs(iso.deltaUJ) < 1e-6);
  const adiab = computeIdealGasProcess('adiabático', 1.0, 300, 10, 2.0, 5 / 3);
  assert.equal(adiab.heatQJ, 0);
  assert.ok(adiab.T2K < adiab.T1K);
});

test('Cap. 11 — Carnot limit yields zero universe entropy production and irreversible engines yield positive dS', () => {
  const rev = computeCarnotEngine(600, 300, 100, 1.0);
  assert.ok(Math.abs(rev.etaCarnot - 0.5) < 1e-9);
  assert.equal(rev.isReversible, true);
  assert.ok(Math.abs(rev.deltaSUniverse_JK) < 1e-6);

  const irrev = computeCarnotEngine(600, 300, 100, 0.7);
  assert.equal(irrev.isReversible, false);
  assert.ok(irrev.deltaSUniverse_JK > 0);
});

test('Cap. 12 — Gauss shell has zero interior E and constant interior V; solid sphere scales linearly inside', () => {
  const shellIn = computeGaussSphere('cascarón', 1.0, 2.0, 0.5);
  assert.equal(shellIn.qEncMicroC, 0);
  assert.equal(shellIn.fieldKVm, 0);

  const shellSurf = computeGaussSphere('cascarón', 1.0, 2.0, 1.0);
  assert.ok(Math.abs(shellIn.potentialKV - shellSurf.potentialKV) < 1e-6);

  const solidMid = computeGaussSphere('sólida', 1.0, 8.0, 0.5);
  assert.ok(Math.abs(solidMid.qEncMicroC - 1.0) < 1e-6);
  assert.ok(Math.abs(solidMid.fieldKVm - 0.5 * solidMid.fieldSurfaceKVm) < 1e-4);
});

test('Cap. 13 — Lorentz cyclotron radius and Wien velocity selector balance E = v B', () => {
  const pureB = computeLorentzCyclotron(2.0, 12.0, 1.5, 0);
  assert.ok(Math.abs(pureB.omegaC - 3.0) < 1e-9);
  assert.ok(Math.abs(pureB.larmorRadius - 4.0) < 1e-9);

  const wien = computeLorentzCyclotron(2.0, 10.0, 2.0, 20.0);
  assert.equal(wien.isWienBalanced, true);
  assert.ok(Math.abs(wien.driftSpeed - 10.0) < 1e-9);
});

test('Cap. 14 — Faraday rotating coil satisfies E_max = N B A omega and 90-degree phase quadrature', () => {
  const res = computeFaradayCoil(100, 0.5, 200, 10); // A = 0.02 m^2 -> peak = 100*0.5*0.02*10 = 10 V
  assert.ok(Math.abs(res.peakEmfV - 10.0) < 1e-6);
  assert.ok(Math.abs(res.rmsEmfV - 10.0 / Math.SQRT2) < 1e-6);
  const at0 = res.samples[0];
  assert.ok(Math.abs(at0.fluxNorm - 1.0) < 1e-6);
  assert.ok(Math.abs(at0.emfV) < 1e-6);
});

test('Cap. 15 — Snell law triggers total internal reflection above critical angle', () => {
  const glassToAir = computeSnellRefraction(1.5, 1.0, 30);
  assert.equal(glassToAir.isTotalInternalReflection, false);
  assert.ok(glassToAir.criticalAngleDeg !== null && Math.abs(glassToAir.criticalAngleDeg - 41.8103) < 0.02);

  const tir = computeSnellRefraction(1.5, 1.0, 50);
  assert.equal(tir.isTotalInternalReflection, true);
  assert.equal(tir.theta2Deg, null);
});

test('Cap. 16 — double-slit pattern has central maximum = 1 and missing order d/a', () => {
  const ds = computeDoubleSlitPattern(550, 20, 5);
  assert.equal(ds.missingOrder, 4);
  const center = ds.samples[Math.floor(ds.samples.length / 2)];
  assert.ok(Math.abs(center.intensity - 1.0) < 1e-6);
});

test('Cap. 17 — special relativity gamma(0.8) = 5/3 and photoelectric threshold cuts emission', () => {
  const rel = computeRelativity(0.8, 3.0, 100);
  assert.ok(Math.abs(rel.gamma - 5 / 3) < 1e-6);
  assert.ok(Math.abs(rel.dilatedTimeYears - 5.0) < 1e-6);
  assert.ok(Math.abs(rel.contractedLengthM - 60.0) < 1e-6);

  const uv = computePhotoelectric(300, 2.3);
  assert.equal(uv.emitted, true);
  assert.ok(uv.kMaxEv > 1.8);

  const red = computePhotoelectric(700, 2.3);
  assert.equal(red.emitted, false);
  assert.equal(red.kMaxEv, 0);
});

test('Cap. 18 — linear fit residual diagnostics distinguish unbiased noise from quadratic curvature', () => {
  const linear = computeLinearVsQuadFit(0.0, 0.25);
  assert.equal(linear.systematicBiasDetected, false);
  assert.ok(linear.rSquared > 0.98);

  const curved = computeLinearVsQuadFit(0.45, 0.25);
  assert.equal(curved.systematicBiasDetected, true);
});
