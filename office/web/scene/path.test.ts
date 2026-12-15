import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WALLS, route } from './path.ts';
import { ZONES, stationFor } from '../model.ts';
import type { State } from '../../tickets.ts';

const ENTRANCE: [number, number] = [-24, 3];
const inWall = ([x, z]: [number, number]) => WALLS.some((w) => Math.abs(x - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2);
const clear = (pts: [number, number][]) => {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
    for (let k = 0; k <= n; k++) if (inWall([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n])) return false;
  }
  return true;
};
const states = Object.keys(ZONES) as State[];

test('every route between any two stations, and from the entrance, avoids every wall', () => {
  const points: [number, number][] = [ENTRANCE, ...states.flatMap((s) => [0, 4, 8].map((i) => stationFor(s, i)))];
  for (const a of points) for (const b of points) {
    const r = [a, ...route(a, b)];
    assert.ok(clear(r), `route ${a} -> ${b} crosses a wall: ${JSON.stringify(r)}`);
  }
});

test('route ends at the target, and a route to the same place is just that place', () => {
  const a = stationFor('building', 0), b = stationFor('qa', 2);
  assert.deepEqual(route(a, b).at(-1), b);
  assert.deepEqual(route(a, a), [a]);
});

test('stations themselves are not inside a wall', () => {
  for (const s of states) for (const i of [0, 1, 2, 3, 8]) assert.equal(inWall(stationFor(s, i)), false, `${s} ${i}`);
});

import { PROPS } from '../props.ts';

test('up to 40 agents per room stand clear of every wall and prop', () => {
  const near = (p: [number, number], r: { x: number; z: number; w: number; d: number }, m: number) => Math.abs(p[0] - r.x) < r.w / 2 + m && Math.abs(p[1] - r.z) < r.d / 2 + m;
  for (const s of states) for (let i = 0; i < 40; i++) {
    const p = stationFor(s, i);
    assert.equal(WALLS.some((w) => near(p, w, 0.3)), false, `${s} ${i} at ${p} touches a wall`);
    assert.equal((PROPS[s] ?? []).some((r) => near(p, r, 0.3)), false, `${s} ${i} at ${p} is inside a prop`);
  }
});
