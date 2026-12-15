import { OBSTACLES, ZONES } from './layout.ts';
import { isWater, MAP, slopeAt } from './terrain.ts';

export const MAX_CRATERS = 6;
type Spot = { x: number; z: number };

function rng(seed: number) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Eight fixed shell impact spots, spread over the map (at least 30 apart), on valid ground away from every position.
function pickSpots(): Spot[] {
  const r = rng(4417), out: Spot[] = [];
  for (let i = 0; i < 4000 && out.length < 8; i++) {
    const x = MAP.minX + 10 + r() * (MAP.maxX - MAP.minX - 20), z = MAP.minZ + 10 + r() * (MAP.maxZ - MAP.minZ - 20);
    if (isWater(x, z) || slopeAt(x, z) >= 0.45) continue;
    if (OBSTACLES.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 1) || Object.values(ZONES).some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 12) || out.some((s) => Math.hypot(x - s.x, z - s.z) < 30)) continue;
    out.push({ x, z });
  }
  return out;
}
export const ARTILLERY: Spot[] = pickSpots();

/** One shell every 7 seconds, in flight for 1.2 seconds, cycling through the spots; null between bursts. */
export function burstAt(t: number): { index: number; age: number } | null {
  const n = Math.floor(t / 7), age = t - n * 7;
  return age < 1.2 ? { index: n % ARTILLERY.length, age } : null;
}
