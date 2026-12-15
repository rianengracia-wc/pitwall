import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heightAt, groundAt, isWater, nearestDry, MAP, slopeAt, WATER_LEVEL, HQ, RIVER, TRENCHES, CRATERS, BRIDGE } from './terrain.ts';

const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const normal = (a: [number, number], b: [number, number]): [number, number] => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };

test('heightAt is deterministic', () => {
  assert.equal(heightAt(12.3, -45.6), heightAt(12.3, -45.6));
});

test('the HQ plateau is flat and well above the water', () => {
  const ring = Array.from({ length: 16 }, (_, i) => heightAt(HQ[0] + Math.cos(i) * 6, HQ[1] + Math.sin(i) * 6));
  assert.ok(Math.max(...ring) - Math.min(...ring) < 0.4);
  assert.ok(Math.min(...ring) - WATER_LEVEL >= 8);
});

test('the river centerline is water and ground 15 units off is dry', () => {
  const [a, b] = [RIVER[1], RIVER[2]], [mx, mz] = mid(a, b), [nx, nz] = normal(a, b);
  assert.ok(heightAt(mx, mz) < WATER_LEVEL);
  assert.equal(isWater(mx, mz), true);
  assert.ok(heightAt(mx + nx * 15, mz + nz * 15) > WATER_LEVEL);
  assert.equal(isWater(mx + nx * 15, mz + nz * 15), false);
});

test('a trench centerline is at least 1.2 lower than 3 units either side', () => {
  const [a, b] = [TRENCHES[0][0], TRENCHES[0][1]], [mx, mz] = mid(a, b), [nx, nz] = normal(a, b), c = heightAt(mx, mz);
  assert.ok(heightAt(mx + nx * 3, mz + nz * 3) - c >= 1.2);
  assert.ok(heightAt(mx - nx * 3, mz - nz * 3) - c >= 1.2);
});

test('a crater centre is much lower than its rim', () => {
  const c = CRATERS[0];
  assert.ok(heightAt(c.x + c.r, c.z) - heightAt(c.x, c.z) >= 1.2);
});

test('the bridge deck carries agents above the river but the ground under it stays river bed', () => {
  const [mx, mz] = mid(BRIDGE.from, BRIDGE.to);
  assert.ok(groundAt(mx, mz) < WATER_LEVEL);
  assert.ok(heightAt(mx, mz) >= WATER_LEVEL + 1.5);
  assert.equal(isWater(mx, mz), false);
});

test('slopeAt is small on the plateau and large on the trench wall', () => {
  assert.ok(slopeAt(HQ[0], HQ[1]) < 0.05);
  const [a, b] = [TRENCHES[0][0], TRENCHES[0][1]], [mx, mz] = mid(a, b), [nx, nz] = normal(a, b);
  assert.ok(slopeAt(mx + nx * 1.2, mz + nz * 1.2) > 0.4);
});

test('nearestDry keeps a dry point, moves a water point to dry ground, and pulls an out-of-bounds point in', () => {
  const [mx, mz] = mid(RIVER[1], RIVER[2]);
  assert.deepEqual(nearestDry(HQ[0], HQ[1]), HQ);
  const w = nearestDry(mx, mz);
  assert.equal(isWater(...w), false);
  assert.ok(Math.hypot(w[0] - mx, w[1] - mz) <= 12);
  const o = nearestDry(MAP.maxX + 50, 0);
  assert.ok(o[0] <= MAP.maxX && isWater(...o) === false);
  assert.ok(Math.hypot(o[0] - MAP.maxX, o[1]) <= 12, 'lands near the nearest edge, not a corner');
});

test('the south edge is sea and the rest of the map is not', () => {
  assert.equal(isWater(0, 95), true);
  assert.equal(isWater(60, 99), true);
  assert.equal(isWater(0, 70), false);
  assert.equal(isWater(-60, 80), false);
});
