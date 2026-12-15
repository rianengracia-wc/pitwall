import type { State } from '../../tickets.ts';

export const MAP = { minX: -150, maxX: 150, minZ: -100, maxZ: 100 };
export const WATER_LEVEL = 1.5;
export const SEA_Z0 = 84;
type P = [number, number];

// Where each state lives on the map (north is -z). Pads are flattened around each so agents always have level ground.
export const SITES: Record<State, P> = {
  planned: [-95, -55], 'needs-you': [-12, -80], qa: [85, -52], 'in-progress': [-78, 22],
  'pr-open': [10, -18], fixing: [68, 50], waiting: [-25, 54], done: [114, 18],
};
export const HQ = SITES.planned;
export const RIVER: P[] = [[150, -60], [100, -35], [60, -10], [20, 5], [-20, 15], [-60, 40], [-100, 70], [-150, 90]];
export const BRIDGE = { from: [16.6, -8.6] as P, to: [23.4, 18.6] as P };
export const TRENCHES: P[][] = [[[-125, -20], [-112, -8], [-100, 2], [-95, 12]], [[-90, 6], [-80, 2], [-68, -4]]];
export const CRATERS = [
  { x: -30, z: -30, r: 4, depth: 2 }, { x: 40, z: -20, r: 5, depth: 2.2 }, { x: 70, z: 40, r: 4, depth: 1.8 }, { x: -60, z: -10, r: 3.5, depth: 1.8 },
  { x: 100, z: 30, r: 4.5, depth: 2.4 }, { x: -10, z: 60, r: 4, depth: 2 }, { x: 20, z: -60, r: 5, depth: 2.2 },
];

const hash = (x: number, z: number) => { let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const vnoise = (x: number, z: number) => {
  const ix = Math.floor(x), iz = Math.floor(z), u = smooth(x - ix), v = smooth(z - iz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, z: number) => { let s = 0, n = 0, amp = 1, f = 1 / 32; for (let i = 0; i < 4; i++) { s += amp * vnoise(x * f, z * f); n += amp; amp /= 2; f *= 2; } return s / n; };

function segDist(x: number, z: number, a: P, b: P) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz));
}
export function distToLine(x: number, z: number, line: P[]) { let d = Infinity; for (let i = 1; i < line.length; i++) d = Math.min(d, segDist(x, z, line[i - 1], line[i])); return d; }

const rough = (x: number, z: number) => 4 + fbm(x, z) * 6 + 10 * smooth((-70 - z) / 30);   // hills, with a ridge along the north edge
const PAD_H = Object.fromEntries(Object.entries(SITES).map(([s, [x, z]]) => [s, s === 'planned' ? 14 : rough(x, z)])) as Record<State, number>;

/** Ground height with no bridge: what the terrain mesh draws. */
export function groundAt(x: number, z: number): number {
  let h = rough(x, z);
  for (const s of Object.keys(SITES) as State[]) { const w = 1 - smooth((Math.hypot(x - SITES[s][0], z - SITES[s][1]) - 11) / 7); if (w > 0) h = h * (1 - w) + PAD_H[s] * w; }
  const wr = 1 - smooth((distToLine(x, z, RIVER) - 4) / 16); h = h * (1 - wr) + 0.2 * wr;
  for (const t of TRENCHES) h -= 1.8 * (1 - smooth((distToLine(x, z, t) - 0.6) / 1.4));
  for (const c of CRATERS) h -= c.depth * (1 - smooth(Math.hypot(x - c.x, z - c.z) / c.r));
  const sea = smooth((z - SEA_Z0) / 10); h = h * (1 - sea) + (WATER_LEVEL - 1) * sea;   // the south edge slopes down into the sea
  return h;
}

const onBridge = (x: number, z: number) => segDist(x, z, BRIDGE.from, BRIDGE.to) < 2.5;
const dir = ((): P => { const dx = BRIDGE.to[0] - BRIDGE.from[0], dz = BRIDGE.to[1] - BRIDGE.from[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const END_A = groundAt(BRIDGE.from[0] - dir[0] * 2.5, BRIDGE.from[1] - dir[1] * 2.5), END_B = groundAt(BRIDGE.to[0] + dir[0] * 2.5, BRIDGE.to[1] + dir[1] * 2.5);
export const BRIDGE_LEN = Math.hypot(BRIDGE.to[0] - BRIDGE.from[0], BRIDGE.to[1] - BRIDGE.from[1]);
/** Deck height along the bridge: a straight line between the two bank heights, never lower than 1.5 above the water. */
export function deckAt(x: number, z: number): number {
  const t = Math.max(0, Math.min(1, ((x - BRIDGE.from[0]) * dir[0] + (z - BRIDGE.from[1]) * dir[1]) / BRIDGE_LEN));
  return Math.max(WATER_LEVEL + 1.5, END_A + (END_B - END_A) * t);
}
export const DECK_ENDS = [END_A, END_B] as const;
/** Height an agent stands at: the ground, or the bridge deck over the river. */
export const heightAt = (x: number, z: number) => (onBridge(x, z) ? Math.max(groundAt(x, z), deckAt(x, z)) : groundAt(x, z));
export const isWater = (x: number, z: number) => !onBridge(x, z) && groundAt(x, z) < WATER_LEVEL;
export function slopeAt(x: number, z: number) { const e = 0.5; return Math.hypot((heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)); }

/** Nearest dry, in-bounds point (spiral search); returns the input when it is already fine. */
export function nearestDry(x: number, z: number): P {
  const ok = (a: number, b: number) => a >= MAP.minX && a <= MAP.maxX && b >= MAP.minZ && b <= MAP.maxZ && !isWater(a, b);
  x = Math.max(MAP.minX, Math.min(MAP.maxX, x)); z = Math.max(MAP.minZ, Math.min(MAP.maxZ, z));
  if (ok(x, z)) return [x, z];
  for (let r = 1; r <= 12; r++) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; }
  return [MAP.minX + 5, MAP.minZ + 5];
}
