import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { groundMatrix } from './instancing.ts';
import { heightAt } from './terrain.ts';
import { OBSTACLES, KINDS } from './layout.ts';

test('groundMatrix puts the instance on the terrain at its position, with its scale', () => {
  const m = groundMatrix(-30, -30, 1.2, [2, 3, 4], 0.5), p = new Vector3(), s = new Vector3();
  m.decompose(p, new Quaternion(), s);
  assert.ok(Math.abs(p.y - (heightAt(-30, -30) + 0.5)) < 1e-9);
  assert.deepEqual([p.x, p.z], [-30, -30]);
  assert.deepEqual([s.x, s.y, s.z].map((n) => +n.toFixed(6)), [2, 3, 4]);
});

test('every obstacle kind in the layout is a known drawable kind, and every kind is used', () => {
  const used = new Set(OBSTACLES.map((o) => o.kind));
  for (const k of used) assert.ok(KINDS.includes(k), `unknown kind ${k}`);
  for (const k of KINDS) assert.ok(used.has(k), `kind ${k} is never placed`);
});
