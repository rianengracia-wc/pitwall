import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTILLERY, burstAt, MAX_CRATERS } from './fire.ts';
import { OBSTACLES, ZONES } from './layout.ts';
import { isWater, MAP, slopeAt } from './terrain.ts';

test('there are 8 artillery spots, all on dry gentle ground, inside the map, clear of obstacles and at least 12 from any position', () => {
  assert.equal(ARTILLERY.length, 8);
  for (const { x, z } of ARTILLERY) {
    assert.equal(isWater(x, z), false); assert.ok(slopeAt(x, z) < 0.45);
    assert.ok(x >= MAP.minX && x <= MAP.maxX && z >= MAP.minZ && z <= MAP.maxZ);
    for (const o of OBSTACLES) assert.ok(Math.hypot(x - o.x, z - o.z) >= o.r + 1, `inside ${o.kind}`);
    for (const [sx, sz] of Object.values(ZONES)) assert.ok(Math.hypot(x - sx, z - sz) >= 12, 'too close to a position');
  }
});

test('burstAt gives at most one burst at a time, every 7 seconds for 1.2 seconds, cycling the spots', () => {
  assert.equal(MAX_CRATERS, 6);
  let seen = 0;
  for (let t = 0; t < 120; t += 0.1) {
    const b = burstAt(t);
    if (b) { assert.ok(b.index >= 0 && b.index < ARTILLERY.length); assert.ok(b.age >= 0 && b.age < 1.2); seen++; }
  }
  assert.ok(seen > 100 && seen < 220);
  assert.equal(burstAt(0.5)!.index, 0); assert.equal(burstAt(7.5)!.index, 1); assert.equal(burstAt(56.5)!.index, 0);
  assert.equal(burstAt(3), null); assert.equal(burstAt(7.0 + 1.3), null);
  assert.deepEqual(burstAt(3.14159), burstAt(3.14159));
});
