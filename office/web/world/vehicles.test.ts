import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATROL, LOOP_LEN, loopAt, heliAt } from './vehicles.ts';
import { OBSTACLES, ROAD_EDGES, ROAD_NODES, ZONES } from './layout.ts';
import { heightAt, isWater } from './terrain.ts';

const segDist = (x: number, z: number, a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz));
};

test('the patrol is a closed loop of road nodes whose legs are all roads', () => {
  assert.deepEqual(PATROL[0], PATROL.at(-1));
  const edge = (a: [number, number], b: [number, number]) => ROAD_EDGES.some(([p, q]) => (ROAD_NODES[p] === a && ROAD_NODES[q] === b) || (ROAD_NODES[p] === b && ROAD_NODES[q] === a));
  for (let i = 1; i < PATROL.length; i++) assert.ok(edge(PATROL[i - 1], PATROL[i]), `leg ${i} is not a road`);
  assert.ok(LOOP_LEN > 100);
});

test('every point on the patrol is on a road, dry and clear of obstacles', () => {
  for (let d = 0; d < LOOP_LEN; d += 1) {
    const { x, z } = loopAt(d);
    assert.ok(ROAD_EDGES.some(([a, b]) => segDist(x, z, ROAD_NODES[a], ROAD_NODES[b]) < 0.5), `off road at ${d}`);
    assert.equal(isWater(x, z), false);
    for (const o of OBSTACLES) assert.ok(Math.hypot(x - o.x, z - o.z) >= o.r, `inside ${o.kind} at ${d}`);
  }
});

test('the loop wraps, and the heading changes smoothly except at corners', () => {
  const a = loopAt(5), b = loopAt(5 + LOOP_LEN);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
  let jumps = 0;
  for (let d = 0; d < LOOP_LEN; d += 1) { const h1 = loopAt(d).heading, h2 = loopAt(d + 1).heading; if (Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1))) > 0.6) jumps++; }
  assert.ok(jumps <= PATROL.length, `${jumps} sharp turns`);
});

test('the helicopter lands on the landing zone, never goes below the ground, and repeats every 40 s', () => {
  const [lx, lz] = ZONES.done;
  for (let t = 0; t <= 40; t += 0.25) {
    const h = heliAt(t);
    assert.ok(h.y >= heightAt(h.x, h.z) + 0.3 - 1e-9, `below ground at ${t}`);
    assert.equal(h.rotor, h.phase !== 'away');
    const r = heliAt(t + 40); assert.ok(Math.abs(h.x - r.x) + Math.abs(h.y - r.y) + Math.abs(h.z - r.z) < 1e-6 && h.phase === r.phase);
  }
  const landed = heliAt(26);
  assert.equal(landed.phase, 'landed');
  assert.deepEqual([landed.x, landed.z], [lx, lz]);
  assert.ok(Math.abs(landed.y - heightAt(lx, lz) - 0.4) < 1e-6);
  assert.equal(heliAt(5).phase, 'away'); assert.equal(heliAt(15).phase, 'in'); assert.equal(heliAt(35).phase, 'out');
});
