import { distToLine, groundAt, isWater, MAP, nearestDry, slopeAt, SITES, TRENCHES, WATER_LEVEL } from './terrain.ts';
import type { State } from '../../tickets.ts';

type P = [number, number];
export const KINDS = ['ruin', 'wire', 'trap', 'tree', 'rock', 'wreck', 'bunker', 'sandbag', 'tent', 'building', 'fort'] as const;
export type Obstacle = { kind: (typeof KINDS)[number]; x: number; z: number; r: number };

export const ZONES = SITES;
export const ENTRANCE: P = [-145, 40];
export const ROAD_NODES: Record<string, P> = {
  E: ENTRANCE, W1: [-122, 34], N1: [-140, 0], N1b: [-132, -36], hq: [-100, -50], ybuild: [-70, 24],
  N2: [-55, -62], N3: [-30, -70], ridge: [-14, -72], N4: [30, -62], N5: [60, -48], town: [80, -46],
  M1: [-30, 4], check: [8, -12], b1: [16.6, -8.6], b2: [23.4, 18.6],
  S1: [0, 34], camp: [-18, 50], S2: [45, 32], depot: [62, 46], S3: [90, 26], lz: [108, 20],
};
export const ROAD_EDGES: [string, string][] = [
  ['E', 'W1'], ['W1', 'N1'], ['N1', 'N1b'], ['N1b', 'hq'], ['W1', 'ybuild'], ['hq', 'N2'], ['N2', 'N3'], ['N3', 'ridge'], ['ridge', 'N4'], ['N4', 'N5'], ['N5', 'town'],
  ['ybuild', 'M1'], ['M1', 'check'], ['check', 'b1'], ['b1', 'b2'], ['check', 'N4'],
  ['b2', 'S1'], ['S1', 'camp'], ['b2', 'S2'], ['S2', 'depot'], ['S2', 'S3'], ['S3', 'lz'],
];
export const ANCHOR: Record<State, string> = { planned: 'hq', 'needs-you': 'ridge', qa: 'town', 'in-progress': 'ybuild', 'pr-open': 'check', fixing: 'depot', waiting: 'camp', done: 'lz' };

// A small seeded generator keeps the layout identical on every load, so renders and tests agree.
function rng(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(20261215);
const roadDist = (x: number, z: number) => Math.min(...ROAD_EDGES.map(([a, b]) => distToLine(x, z, [ROAD_NODES[a], ROAD_NODES[b]])));
const siteDist = (x: number, z: number) => Math.min(...Object.values(SITES).map(([sx, sz]) => Math.hypot(x - sx, z - sz)));

export const OBSTACLES: Obstacle[] = [];
function place(kind: Obstacle['kind'], count: number, r: number, around: P | null, spread: number, opts: { ring?: boolean } = {}) {
  let made = 0;
  for (let t = 0; t < 800 && made < count; t++) {
    const a = rand() * Math.PI * 2, d = opts.ring ? 10 + r + rand() * 6 : Math.sqrt(rand()) * spread;
    const x = around ? around[0] + Math.cos(a) * d : MAP.minX + 8 + rand() * (MAP.maxX - MAP.minX - 16), z = around ? around[1] + Math.sin(a) * d : MAP.minZ + 8 + rand() * (MAP.maxZ - MAP.minZ - 16);
    if (x < MAP.minX + 6 || x > MAP.maxX - 6 || z < MAP.minZ + 6 || z > MAP.maxZ - 6) continue;
    if (isWater(x, z) || groundAt(x, z) < WATER_LEVEL + 1 || slopeAt(x, z) > 0.6 || roadDist(x, z) < r + 2 || siteDist(x, z) < r + 10) continue;
    if (OBSTACLES.some((o) => Math.hypot(x - o.x, z - o.z) < (o.r + r) * 0.9)) continue;
    OBSTACLES.push({ kind, x: +x.toFixed(2), z: +z.toFixed(2), r }); made++;
  }
}
OBSTACLES.push({ kind: 'fort', x: SITES.planned[0], z: SITES.planned[1] - 17, r: 7 });   // the HQ fort, reserved first so nothing else lands on it
place('building', 4, 6, SITES.planned, 0, { ring: true });
place('ruin', 10, 5, SITES.qa, 38);
for (const t of TRENCHES) for (let i = 1; i < t.length; i++) { const m: P = [(t[i - 1][0] + t[i][0]) / 2, (t[i - 1][1] + t[i][1]) / 2]; place('wire', 3, 1.5, m, 12); place('trap', 3, 1.3, m, 10); }
place('bunker', 1, 3, SITES['needs-you'], 0, { ring: true }); place('bunker', 1, 3, SITES.planned, 0, { ring: true }); place('bunker', 1, 3, SITES['pr-open'], 0, { ring: true }); place('bunker', 1, 3, SITES.qa, 0, { ring: true });
place('sandbag', 5, 2.5, SITES.qa, 0, { ring: true }); place('sandbag', 5, 2.5, SITES['pr-open'], 0, { ring: true });
place('tent', 5, 3, SITES.waiting, 0, { ring: true }); place('tent', 3, 3, SITES.planned, 0, { ring: true });
place('wreck', 3, 3, SITES.fixing, 0, { ring: true }); place('wreck', 2, 3, SITES['pr-open'], 40);
place('tree', 40, 1.2, null, 0); place('rock', 25, 1.6, null, 0);

export { nearestDry };
