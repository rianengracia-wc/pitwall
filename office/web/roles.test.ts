import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roleFor } from './roles.ts';
import { STATE_COLOR } from './colors.ts';
import type { State } from '../tickets.ts';

const states = Object.keys(STATE_COLOR) as State[];

test('every state has a role', () => {
  for (const s of states) { const r = roleFor(s, 0); assert.ok(r.kind, s); assert.ok(['soldier', 'woman'].includes(r.body), s); }
});

test('planned carries a pistol and a clipboard', () => {
  assert.ok(roleFor('planned', 0).gear.includes('pistol') && roleFor('planned', 0).gear.includes('clipboard'));
});

test('roles by state match the table', () => {
  const kinds = Object.fromEntries(states.map((s) => [s, roleFor(s, 0).kind]));
  assert.deepEqual(kinds, { planned: 'officer', 'in-progress': 'engineer', waiting: 'civilian', 'needs-you': 'operator', done: 'celebrant' });
});

test('civilians alternate body by index and carry no gear', () => {
  assert.equal(roleFor('waiting', 0).body, 'woman');
  assert.equal(roleFor('waiting', 1).body, 'soldier');
  assert.equal(roleFor('waiting', 2).body, 'woman');
  assert.deepEqual(roleFor('waiting', 3).gear, []);
});

test('the same inputs always give the same role', () => {
  for (const s of states) assert.deepEqual(roleFor(s, 4), roleFor(s, 4));
});
