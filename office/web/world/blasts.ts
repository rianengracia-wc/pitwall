import { OBSTACLES } from './layout.ts';
import { isWater, MAP, slopeAt } from './terrain.ts';

export type Kind = 'shell' | 'artillery' | 'victory' | 'tank' | 'shot';
type P = [number, number];

const ok = (x: number, z: number) => x >= MAP.minX && x <= MAP.maxX && z >= MAP.minZ && z <= MAP.maxZ && !isWater(x, z) && slopeAt(x, z) < 0.45 && OBSTACLES.every((o) => Math.hypot(x - o.x, z - o.z) >= o.r + 1.5);
const rings = new Map<string, P[]>();
function candidates(site: P): P[] {
  const key = site.join(','), hit = rings.get(key);
  if (hit) return hit;
  const out: P[] = [];
  for (let r = 14; r <= 20; r++) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2 + r * 0.21, x = site[0] + Math.cos(a) * r, z = site[1] + Math.sin(a) * r; if (ok(x, z)) out.push([x, z]); }
  rings.set(key, out);
  return out;
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Where an incoming shell lands for a given enemy: valid ground 14 to 20 units from the position it is attacking, fixed per enemy id. */
export function impactSpot(enemyId: string, site: P): P {
  const c = candidates(site);
  return c.length ? c[hash(enemyId) % c.length] : [site[0] + 14, site[1]];
}

/** Camera shake strength in [0, 1]: strongest at the blast, gone at 80 units away or after 0.8 seconds. */
export function shakeAmount(distance: number, age: number): number {
  if (distance >= 80 || age >= 0.8) return 0;
  return (1 - distance / 80) * (1 - age / 0.8);
}

/** The ground point the camera is looking at (where its view ray meets y = 0), or the point straight below it when it looks level or up. Sound and shake measure from here, so a high overview still hears what it is looking at. */
export function groundFocus(pos: [number, number, number], dir: [number, number, number]): [number, number] {
  if (dir[1] >= -1e-6) return [pos[0], pos[2]];
  const t = -pos[1] / dir[1];
  return [pos[0] + dir[0] * t, pos[2] + dir[2] * t];
}
