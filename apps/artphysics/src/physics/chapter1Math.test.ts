import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePendulumGravityUncertainty,
  computeVectorBench2D,
  evaluateDimensionalFormula,
} from './chapter1Math';

test('Pendulum gravity uncertainty propagates in quadrature and doubles relative period contribution', () => {
  // L = 1.000 ± 0.005 m (0.5%), T = 2.006 ± 0.020 s (~1.0% -> doubled to ~2.0% in g)
  const res = computePendulumGravityUncertainty({
    lengthM: 1.0,
    sigmaLengthM: 0.005,
    periodS: 2.006,
    sigmaPeriodS: 0.02,
  });

  assert.ok(Math.abs(res.g - 9.81) < 0.05);
  assert.ok(Math.abs(res.relLengthTerm - 0.005) < 1e-9);
  assert.ok(Math.abs(res.relPeriodTerm - (2 * 0.02) / 2.006) < 1e-9);
  assert.equal(res.dominantSource, 'T');
  assert.ok(Math.abs(res.varianceShareLengthPct + res.varianceSharePeriodPct - 100) < 1e-6);
  assert.ok(res.varianceSharePeriodPct > 90);
});

test('Dimensional homogeneity checker validates pendulum, centripetal force, and wave speed exact solutions', () => {
  // Pendulum: T ~ L^(1/2) m^0 g^(-1/2)
  const pendWrong = evaluateDimensionalFormula('pendulum', [1, 0.5, -1]);
  assert.equal(pendWrong.isHomogeneous, false);

  const pendRight = evaluateDimensionalFormula('pendulum', [0.5, 0, -0.5]);
  assert.equal(pendRight.isHomogeneous, true);
  assert.deepEqual(pendRight.resultingDims, { L: 0, M: 0, T: 1 });

  // Centripetal force: F_c ~ m^1 v^2 r^-1
  const fcRight = evaluateDimensionalFormula('centripetal', [1, 2, -1]);
  assert.equal(fcRight.isHomogeneous, true);
  assert.deepEqual(fcRight.resultingDims, { L: 1, M: 1, T: -2 });

  // Wave speed on string: v ~ F_T^(1/2) mu^(-1/2) L^0
  const waveRight = evaluateDimensionalFormula('waveSpeed', [0.5, -0.5, 0]);
  assert.equal(waveRight.isHomogeneous, true);
  assert.deepEqual(waveRight.resultingDims, { L: 1, M: 0, T: -1 });
});

test('2D vector bench computes magnitude, dot projection, cross area, and right-hand sign accurately', () => {
  // Orthogonal basis: A = (3, 0), B = (0, 4) -> A·B = 0, A×B = +12 k (out of plane)
  const ortho = computeVectorBench2D(3, 0, 0, 4);
  assert.equal(ortho.magA, 3);
  assert.equal(ortho.magB, 4);
  assert.equal(ortho.dot, 0);
  assert.equal(ortho.crossZ, 12);
  assert.equal(ortho.crossArea, 12);
  assert.equal(ortho.crossDirection, 'out');
  assert.ok(Math.abs(ortho.interiorAngleDeg - 90) < 1e-6);
  assert.equal(ortho.sumMag, 5);

  // Reversed order: A = (0, 4), B = (3, 0) -> A×B = -12 k (into plane)
  const rev = computeVectorBench2D(0, 4, 3, 0);
  assert.equal(rev.crossZ, -12);
  assert.equal(rev.crossDirection, 'in');

  // Parallel projection: A = (3, 4), B = (5, 0) -> proj_B(A) = 3 along x
  const proj = computeVectorBench2D(3, 4, 5, 0);
  assert.equal(proj.dot, 15);
  assert.ok(Math.abs(proj.projAScalarOnB - 3) < 1e-9);
  assert.ok(Math.abs(proj.projAX - 3) < 1e-9);
  assert.ok(Math.abs(proj.projAY) < 1e-9);
});
