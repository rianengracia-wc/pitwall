import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, ANCHOR, ROAD_NODES, ROAD_EDGES, OBSTACLES, ENTRANCE } from './layout.ts';
import { MAP, isWater, slopeAt } from './terrain.ts';
import { stationFor } from '../model.ts';
import type { State } from '../../tickets.ts';

const states = Object.keys(ZONES) as State[];
const inMap = ([x, z]: [number, number]) => x >= MAP.minX && x <= MAP.maxX && z >= MAP.minZ && z <= MAP.maxZ;
const segDist = (p: [number, number], a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz));
};

test('every position is inside the map, dry and gentle', () => {
  for (const s of states) { const p = ZONES[s]; assert.ok(inMap(p), s); assert.equal(isWater(...p), false, s); assert.ok(slopeAt(...p) < 0.45, s); }
});

test('the road graph is well formed and connected', () => {
  for (const s of states) assert.ok(ANCHOR[s] in ROAD_NODES, s);
  for (const [a, b] of ROAD_EDGES) { assert.ok(a in ROAD_NODES && b in ROAD_NODES, `${a}-${b}`); }
  const seen = new Set(['E']), todo = ['E'];
  while (todo.length) { const n = todo.pop()!; for (const [a, b] of ROAD_EDGES) { const o = a === n ? b : b === n ? a : null; if (o && !seen.has(o)) { seen.add(o); todo.push(o); } } }
  assert.equal(seen.size, Object.keys(ROAD_NODES).length);
  assert.deepEqual(ROAD_NODES.E, ENTRANCE);
});

test('road nodes are in the map and not in open water', () => {
  for (const [k, p] of Object.entries(ROAD_NODES)) { assert.ok(inMap(p), k); assert.equal(isWater(...p), false, k); }
});

test('no obstacle sits on a road', () => {
  for (const o of OBSTACLES) for (const [a, b] of ROAD_EDGES) assert.ok(segDist([o.x, o.z], ROAD_NODES[a], ROAD_NODES[b]) >= o.r + 1, `${o.kind} at ${o.x},${o.z}`);
});

test('obstacles are dry and inside the map', () => {
  assert.ok(OBSTACLES.length >= 100);
  for (const o of OBSTACLES) { assert.ok(inMap([o.x, o.z])); assert.equal(isWater(o.x, o.z), false); }
});

test('up to 40 agents per position stand on dry gentle ground clear of obstacles', () => {
  for (const s of states) for (let i = 0; i < 40; i++) {
    const p = stationFor(s, i);
    assert.equal(isWater(...p), false, `${s} ${i} in water`);
    assert.ok(slopeAt(...p) < 0.45, `${s} ${i} too steep`);
    for (const o of OBSTACLES) assert.ok(Math.hypot(p[0] - o.x, p[1] - o.z) >= o.r + 0.8, `${s} ${i} inside ${o.kind} at ${o.x},${o.z}`);
  }
});
