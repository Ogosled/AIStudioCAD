import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAtwoodSystem,
  computeBankedCurveDynamics,
  computeInclinedPlaneDynamics,
  STD_G,
} from './chapter3Math';

test('Atwood vertical and table systems satisfy Newton second law and tension bounds', () => {
  // Equal masses -> equilibrium with T = m g
  const eq = computeAtwoodSystem({ mode: 'vertical', m1Kg: 2.0, m2Kg: 2.0 });
  assert.equal(eq.acceleration, 0);
  assert.ok(Math.abs(eq.tension - 2.0 * STD_G) < 1e-9);
  assert.equal(eq.isStatic, true);

  // Unequal masses m1=2, m2=4 -> a = g/3, T = (16/6)g < m2*g and > m1*g
  const mov = computeAtwoodSystem({ mode: 'vertical', m1Kg: 2.0, m2Kg: 4.0 });
  assert.ok(Math.abs(mov.acceleration - STD_G / 3) < 1e-9);
  assert.ok(mov.tension > mov.weight1 && mov.tension < mov.weight2);

  // Table with high static friction stays at rest with T = m2*g
  const stuck = computeAtwoodSystem({
    mode: 'table',
    m1Kg: 4.0,
    m2Kg: 1.0,
    muS: 0.4,
    muK: 0.3,
  });
  assert.equal(stuck.isStatic, true);
  assert.equal(stuck.acceleration, 0);
  assert.ok(Math.abs(stuck.tension - STD_G) < 1e-9);

  // Table once sliding switches to muK
  const slide = computeAtwoodSystem({
    mode: 'table',
    m1Kg: 2.0,
    m2Kg: 2.0,
    muS: 0.4,
    muK: 0.25,
  });
  assert.equal(slide.isStatic, false);
  const expectedA = ((2.0 - 0.25 * 2.0) * STD_G) / 4.0;
  assert.ok(Math.abs(slide.acceleration - expectedA) < 1e-9);
});

test('Inclined plane enforces passive static friction below arctan(mu_s) and kinetic jump above', () => {
  // mu_s = 0.50 -> critical angle arctan(0.5) = 26.565 deg
  const staticCase = computeInclinedPlaneDynamics({
    massKg: 2.0,
    angleDeg: 20,
    muS: 0.5,
    muK: 0.3,
  });
  assert.equal(staticCase.regime, 'static');
  assert.equal(staticCase.acceleration, 0);
  assert.ok(Math.abs(staticCase.activeFriction - staticCase.parallelGravity) < 1e-9);
  assert.ok(Math.abs(staticCase.criticalAngleDeg - 26.565) < 0.01);

  // At 30 deg > 26.565 deg -> sliding with a = g(sin30 - 0.3 cos30)
  const slideCase = computeInclinedPlaneDynamics({
    massKg: 2.0,
    angleDeg: 30,
    muS: 0.5,
    muK: 0.3,
  });
  assert.equal(slideCase.regime, 'sliding');
  const expectedA = STD_G * (Math.sin(Math.PI / 6) - 0.3 * Math.cos(Math.PI / 6));
  assert.ok(Math.abs(slideCase.acceleration - expectedA) < 1e-9);
  assert.ok(Math.abs(slideCase.activeFriction - slideCase.kineticFriction) < 1e-9);
});

test('Banked curve reverses friction across ideal speed and detects skidding thresholds', () => {
  // r = 100 m, bank = 15 deg, mu_s = 0.60
  const ideal = Math.sqrt(100 * STD_G * Math.tan((15 * Math.PI) / 180));
  const atIdeal = computeBankedCurveDynamics({
    radiusM: 100,
    bankDeg: 15,
    muS: 0.6,
    speedMs: ideal,
  });
  assert.equal(atIdeal.frictionDirection, 'zero');
  assert.equal(atIdeal.status, 'safe');
  assert.ok(Math.abs(atIdeal.frictionForceN) < 1e-6);

  // Below ideal -> friction points outward (upslope)
  const slow = computeBankedCurveDynamics({
    radiusM: 100,
    bankDeg: 25,
    muS: 0.2,
    speedMs: 5,
  });
  assert.equal(slow.frictionDirection, 'outward');
  assert.equal(slow.status, 'slide-in');

  // Above maxSpeed -> skidding outward, friction required inward
  const fast = computeBankedCurveDynamics({
    radiusM: 100,
    bankDeg: 15,
    muS: 0.6,
    speedMs: (atIdeal.maxSpeedMs ?? 50) + 5,
  });
  assert.equal(fast.frictionDirection, 'inward');
  assert.equal(fast.status, 'skid-out');
});
