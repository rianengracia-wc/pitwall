import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepToward, poseFor } from './actors.ts';

test('stepToward moves at most speed*dt and heads toward the target', () => {
  const r = stepToward([0, 0], [10, 0], 0.5, 4);
  assert.deepEqual(r.pos, [2, 0]);
  assert.equal(r.arrived, false);
  assert.equal(r.heading, Math.atan2(10, 0));
});

test('stepToward arrives without overshooting', () => {
  const r = stepToward([0, 0], [0.05, 0], 1, 4);
  assert.equal(r.arrived, true);
  assert.deepEqual(r.pos, [0.05, 0]);
});

test('poseFor gives each state its action, and a rest when no worker is alive', () => {
  assert.equal(poseFor('in-progress', true), 'type');
  assert.equal(poseFor('in-progress', false), 'rest');
  assert.equal(poseFor('fixing', true), 'hammer');
  assert.equal(poseFor('qa', true), 'aim');
  assert.equal(poseFor('planned', true), 'point');
  assert.equal(poseFor('needs-you', false), 'wave');
  assert.equal(poseFor('done', false), 'cheer');
  assert.equal(poseFor('pr-open', true), 'stand');
});
