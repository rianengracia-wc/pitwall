import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tankState, tankDistance, CYCLE } from './tank.ts';

test('the tank patrols, is hit, burns, then patrols again, on a 90 second cycle', () => {
  assert.equal(CYCLE, 90);
  assert.equal(tankState(10), 'patrol'); assert.equal(tankState(61), 'hit'); assert.equal(tankState(70), 'burning'); assert.equal(tankState(85), 'patrol');
  for (let t = 0; t <= 90; t += 0.5) assert.equal(tankState(t), tankState(t + 90), `t=${t}`);
});

test('the tank only advances while patrolling, and never goes backwards', () => {
  let prev = tankDistance(0), prevState = tankState(0);
  for (let t = 0.5; t <= 270; t += 0.5) {
    const d = tankDistance(t), s = tankState(t);
    assert.ok(d >= prev - 1e-9, 'went backwards');
    if (s !== 'patrol' && prevState !== 'patrol') assert.ok(Math.abs(d - prev) < 1e-9, `moved while ${s} at ${t}`);
    prev = d; prevState = s;
  }
  assert.ok(tankDistance(90) > tankDistance(60) - 1e-9);
});
