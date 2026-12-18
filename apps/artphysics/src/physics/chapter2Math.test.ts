import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareProjectileVacuumVsDrag,
  computeRectilinearKinematics,
  computeTerminalVelocityProfile,
} from './chapter2Math';

test('Rectilinear kinematics satisfies integral displacement and finds exact turning point', () => {
  // Vertical throw: x0 = 0, v0 = 20 m/s, a = -10 m/s^2 -> turning time = 2.0 s, apex = 20 m
  const res = computeRectilinearKinematics({
    x0: 0,
    v0: 20,
    a: -10,
    tMax: 4,
    tCursor: 2,
  });

  assert.equal(res.turningTime, 2);
  assert.ok(Math.abs(res.cursor.v) < 1e-9);
  assert.ok(Math.abs(res.cursor.x - 20) < 1e-9);
  assert.ok(Math.abs(res.displacement - 20) < 1e-9);
});

test('Quadratic drag reduces range, shifts apex beyond midpoint, and lowers optimal angle below 45 deg', () => {
  const vacuum = compareProjectileVacuumVsDrag({ v0: 30, angleDeg: 45, dragK: 0 });
  assert.ok(Math.abs(vacuum.vacuumRange - vacuum.dragRange) < 0.4);
  assert.equal(vacuum.optimalAngleDeg, 45);

  const airy = compareProjectileVacuumVsDrag({ v0: 35, angleDeg: 45, dragK: 0.012 });
  assert.ok(airy.dragRange < airy.vacuumRange);
  assert.ok(airy.rangeLossPercent > 20);
  assert.ok(airy.optimalAngleDeg < 45);
  assert.ok(airy.apexRatioX > 0.51);
});

test('Terminal velocity profile matches v_T = sqrt(mg/c) and approaches 95% at tau*atanh(0.95)', () => {
  // Tennis ball: m = 0.058 kg, r = 3.35 cm, Cd = 0.51 -> v_T ~ 22.8 m/s
  const tennis = computeTerminalVelocityProfile({
    massKg: 0.058,
    radiusCm: 3.35,
    dragCd: 0.51,
  });

  assert.ok(tennis.terminalSpeed > 20 && tennis.terminalSpeed < 26);
  const vAt95 = tennis.terminalSpeed * Math.tanh(tennis.timeTo95Percent / tennis.tauSeconds);
  assert.ok(Math.abs(vAt95 / tennis.terminalSpeed - 0.95) < 1e-6);

  const last = tennis.samples[tennis.samples.length - 1];
  assert.ok(last.vDrag < tennis.terminalSpeed);
  assert.ok(last.vDrag > 0.98 * tennis.terminalSpeed);
  assert.ok(last.vVacuum > last.vDrag);
});
