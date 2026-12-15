import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route, shortestPath } from './path.ts';
import { ZONES, ENTRANCE, OBSTACLES, ROAD_NODES } from '../world/layout.ts';
import { isWater } from '../world/terrain.ts';
import { stationFor } from '../model.ts';
import type { State } from '../../tickets.ts';

const states = Object.keys(ZONES) as State[];
const clear = (pts: [number, number][]) => {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
      if (isWater(x, z) || OBSTACLES.some((o) => Math.hypot(x - o.x, z - o.z) < o.r)) return false;
    }
  }
  return true;
};

test('shortestPath picks the shorter side of a square and reports unreachable nodes', () => {
  const nodes: Record<string, [number, number]> = { a: [0, 0], b: [10, 0], c: [10, 10], d: [0, 30], z: [99, 99] };
  const edges: [string, string][] = [['a', 'b'], ['b', 'c'], ['a', 'd'], ['d', 'c']];
  assert.deepEqual(shortestPath(nodes, edges, 'a', 'c'), ['a', 'b', 'c']);
  assert.deepEqual(shortestPath(nodes, edges, 'a', 'z'), []);
});

test('route ends at its target, and a route to the same place is just that place', () => {
  const a = stationFor('in-progress', 0), b = stationFor('waiting', 2);
  assert.deepEqual(route(a, b).at(-1), b);
  assert.deepEqual(route(a, a), [a]);
});

test('every route between stations, and from the entrance, avoids water and obstacles', () => {
  const points: [number, number][] = [ENTRANCE, ...states.flatMap((s) => [0, 4, 8].map((i) => stationFor(s, i)))];
  for (const a of points) for (const b of points) {
    const r = [a, ...route(a, b)];
    assert.ok(clear(r), `route ${a} -> ${b} crosses water or an obstacle: ${JSON.stringify(r)}`);
  }
});

test('crossing the river goes over the bridge', () => {
  const r = route(stationFor('planned', 0), stationFor('waiting', 0));
  assert.ok(r.some((p) => p[0] === ROAD_NODES.b1[0] && p[1] === ROAD_NODES.b1[1]));
  assert.ok(r.some((p) => p[0] === ROAD_NODES.b2[0] && p[1] === ROAD_NODES.b2[1]));
});

import { ROAD_EDGES } from '../world/layout.ts';

test('a route from any point on a road to any station avoids water and obstacles (an agent re-targeted mid-walk)', () => {
  for (const [a, b] of ROAD_EDGES) {
    const [ax, az] = ROAD_NODES[a], [bx, bz] = ROAD_NODES[b], n = Math.max(1, Math.floor(Math.hypot(bx - ax, bz - az) / 3));
    for (let k = 0; k <= n; k++) {
      const from: [number, number] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      for (const s of states) { const r = [from, ...route(from, stationFor(s, 0))]; assert.ok(clear(r), `from ${from} (${a}-${b}) to ${s}: ${JSON.stringify(r)}`); }
    }
  }
});
