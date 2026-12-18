import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enforces default-deny safety net and verified auth primitives', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesContent, /function isVerified\(\)/);
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /function isValidId\(id\)/);
});

test('firestore.rules forbids collection enumeration on /users and /sharedSnapshots', () => {
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*?allow list: if false;/);
  assert.match(rulesContent, /match \/sharedSnapshots\/\{shareId\}[\s\S]*?allow list: if false;/);
  assert.match(rulesContent, /match \/sharedSnapshots\/\{shareId\}[\s\S]*?allow update: if false;/);
});

test('firestore.rules enforces strict schema allowlists, request.time, and all 5 simulator types', () => {
  assert.ok(rulesContent.includes("hasAll(["), 'Must enforce required field allowlists');
  assert.ok(rulesContent.includes("hasOnly(["), 'Must enforce exact field allowlists');
  assert.ok(rulesContent.includes('affectedKeys().hasOnly('), 'Must restrict update field mutations');
  assert.ok(rulesContent.includes('== request.time'), 'Must enforce server timestamps');
  assert.ok(
    rulesContent.includes("['projectile', 'pendulum', 'orbit', 'lorentz', 'waves', 'thermo', 'optics']"),
    'Must allow all 7 3D simulator types'
  );
  assert.ok(
    rulesContent.includes("['quadratic', 'linear', 'sinusoidal', 'exponential']"),
    'Must validate all 4 regression models'
  );
});
