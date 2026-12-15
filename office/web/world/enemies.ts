import type { Ticket } from '../../tickets.ts';
import { OBSTACLES, ZONES } from './layout.ts';
import { isWater, MAP, slopeAt } from './terrain.ts';

export const MAX_ENEMIES = 12;
export type Enemy = { id: string; ticketId: string; kind: 'raider' | 'scout'; x: number; z: number; aimX: number; aimZ: number };
type P = [number, number];

const ok = (x: number, z: number) =>
  x >= MAP.minX + 4 && x <= MAP.maxX - 4 && z >= MAP.minZ + 4 && z <= MAP.maxZ - 4 && !isWater(x, z) && slopeAt(x, z) < 0.45 &&
  OBSTACLES.every((o) => Math.hypot(x - o.x, z - o.z) >= o.r + 1.5) && Object.values(ZONES).every(([sx, sz]) => Math.hypot(x - sx, z - sz) >= 15);

const rings = new Map<string, P[]>();
/** Valid ground on rings 26 to 38 units from a position, in a fixed order. */
function candidates(site: P): P[] {
  const key = site.join(','), hit = rings.get(key);
  if (hit) return hit;
  const out: P[] = [];
  for (const r of [26, 28, 30, 32, 34, 36, 38]) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2 + r * 0.13, x = site[0] + Math.cos(a) * r, z = site[1] + Math.sin(a) * r; if (ok(x, z)) out.push([x, z]); }
  rings.set(key, out);
  return out;
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Raiders for failing tickets (one per fix round, 1 to 4) and a scout for a ticket waiting on you; at most 12 in all. Each enemy's spot depends only on its own id. */
export function enemiesFor(tickets: Ticket[]): Enemy[] {
  const out: Enemy[] = [];
  for (const t of tickets) {
    const spec = t.state === 'fixing' ? { kind: 'raider' as const, n: Math.max(1, Math.min(4, t.fixRound ?? 1)), site: ZONES.fixing } : t.state === 'needs-you' ? { kind: 'scout' as const, n: 1, site: ZONES['needs-you'] } : null;
    if (!spec) continue;
    const c = candidates(spec.site);
    if (!c.length) continue;
    for (let k = 0; k < spec.n; k++) { const [x, z] = c[hash(`${t.id}:${k}`) % c.length]; out.push({ id: `${t.id}:${k}`, ticketId: t.id, kind: spec.kind, x, z, aimX: spec.site[0], aimZ: spec.site[1] }); }
  }
  return out.slice(0, MAX_ENEMIES);
}
