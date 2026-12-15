import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impactSpot, shakeAmount } from './blasts.ts';
import { emit, on } from './events.ts';
import { OBSTACLES, ZONES } from './layout.ts';
import { isWater, MAP, slopeAt } from './terrain.ts';

test('impactSpot is deterministic, 14 to 20 from the site, on dry gentle ground clear of obstacles', () => {
  for (const site of Object.values(ZONES)) for (let i = 0; i < 30; i++) {
    const a = impactSpot(`e${i}`, site), b = impactSpot(`e${i}`, site);
    assert.deepEqual(a, b);
    const d = Math.hypot(a[0] - site[0], a[1] - site[1]);
    assert.ok(d >= 14 - 1e-6 && d <= 20 + 1e-6, `distance ${d}`);
    assert.equal(isWater(...a), false); assert.ok(slopeAt(...a) < 0.45);
    assert.ok(a[0] >= MAP.minX && a[0] <= MAP.maxX && a[1] >= MAP.minZ && a[1] <= MAP.maxZ);
    for (const o of OBSTACLES) assert.ok(Math.hypot(a[0] - o.x, a[1] - o.z) >= o.r + 1.5, `inside ${o.kind}`);
  }
});

test('shakeAmount is 1 at most, falls with distance and age, and is zero at 80 units or 0.8 seconds', () => {
  assert.ok(shakeAmount(0, 0) <= 1 && shakeAmount(0, 0) > 0.9);
  assert.ok(shakeAmount(20, 0.1) > shakeAmount(40, 0.1));
  assert.ok(shakeAmount(20, 0.1) > shakeAmount(20, 0.4));
  assert.equal(shakeAmount(80, 0), 0); assert.equal(shakeAmount(10, 0.8), 0); assert.equal(shakeAmount(200, 5), 0);
});

test('events reach listeners until they unsubscribe', () => {
  const seen: string[] = [];
  const off = on((e) => seen.push(e.kind));
  emit({ kind: 'shell', x: 1, z: 2 }); emit({ kind: 'victory', x: 3, z: 4 });
  off(); emit({ kind: 'tank', x: 5, z: 6 });
  assert.deepEqual(seen, ['shell', 'victory']);
});

import { groundFocus } from './blasts.ts';

test('groundFocus is where the camera looks at the ground, or straight below when it looks level or up', () => {
  const [x, z] = groundFocus([0, 150, 170], [0, -150, -170]);
  assert.ok(Math.abs(x) < 1e-6 && Math.abs(z) < 1e-6);
  const [a, b] = groundFocus([10, 20, 30], [1, 0, 0]);
  assert.deepEqual([a, b], [10, 30]);
  const [c, d] = groundFocus([10, 20, 30], [0, 1, 0]);
  assert.deepEqual([c, d], [10, 30]);
});
