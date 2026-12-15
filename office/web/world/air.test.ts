import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destroyerAt, gunboatAt, jetAt, convoyAt } from './air.ts';
import { LOOP_LEN } from './vehicles.ts';
import { OBSTACLES, ROAD_EDGES, ROAD_NODES } from './layout.ts';
import { distToLine, groundAt, heightAt, isWater, MAP, RIVER, WATER_LEVEL } from './terrain.ts';

test('the destroyer stays on water inside the map and moves continuously', () => {
  let prev = destroyerAt(0);
  for (let t = 1; t <= 300; t++) {
    const d = destroyerAt(t);
    assert.equal(isWater(d.x, d.z), true, `on land at ${t}`);
    assert.ok(d.x >= MAP.minX && d.x <= MAP.maxX && d.z >= MAP.minZ && d.z <= MAP.maxZ);
    assert.ok(Math.hypot(d.x - prev.x, d.z - prev.z) < 3, 'moves too fast');
    prev = d;
  }
});

test('the gunboat stays in the river over a full cycle', () => {
  for (let t = 0; t <= 400; t += 1) {
    const g = gunboatAt(t);
    assert.ok(groundAt(g.x, g.z) < WATER_LEVEL, `out of water at ${t}`);   // ground, not isWater: the bridge deck over the river is not water
    assert.ok(distToLine(g.x, g.z, RIVER) < 3, `off the river at ${t}`);
  }
});

test('jets fly well above the ground, only during their crossing, and repeat every 45 s', () => {
  for (const k of [0, 1] as const) for (let t = 0; t <= 45; t += 0.25) {
    const j = jetAt(t, k);
    assert.ok(j.y >= heightAt(j.x, j.z) + 40, `too low at ${t}`);
    assert.equal(j.visible, t % 45 < 14);
    const r = jetAt(t + 45, k);
    assert.ok(Math.abs(j.x - r.x) + Math.abs(j.y - r.y) + Math.abs(j.z - r.z) < 1e-6);
  }
  assert.ok(Math.abs(jetAt(5, 0).z - jetAt(5, 1).z) >= 5);
});

test('every convoy vehicle stays on a road, dry and clear of obstacles', () => {
  const segDist = (x: number, z: number, a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)); };
  for (let k = 0; k < 4; k++) for (let d = 0; d < LOOP_LEN; d += 2) {
    const c = convoyAt(d, k);
    assert.ok(ROAD_EDGES.some(([a, b]) => segDist(c.x, c.z, ROAD_NODES[a], ROAD_NODES[b]) < 0.5), `off road k=${k} d=${d}`);
    assert.equal(isWater(c.x, c.z), false);
    for (const o of OBSTACLES) assert.ok(Math.hypot(c.x - o.x, c.z - o.z) >= o.r, `inside ${o.kind}`);
  }
});
