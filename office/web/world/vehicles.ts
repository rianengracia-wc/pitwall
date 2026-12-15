import { ROAD_NODES as N, ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';

type P = [number, number];

/** A closed loop over roads (ridge, east, checkpoint, west, headquarters, back to the ridge); points are the road nodes themselves. */
export const PATROL: P[] = [N.ridge, N.N4, N.check, N.M1, N.ybuild, N.W1, N.N1, N.N1b, N.hq, N.N2, N.N3, N.ridge];
const LEGS = PATROL.slice(1).map((p, i) => Math.hypot(p[0] - PATROL[i][0], p[1] - PATROL[i][1]));
export const LOOP_LEN = LEGS.reduce((a, b) => a + b, 0);

/** The point `d` units along the patrol (wraps), with the direction of travel. */
export function loopAt(d: number): { x: number; z: number; heading: number } {
  let s = ((d % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
  for (let i = 0; i < LEGS.length; i++) {
    if (s <= LEGS[i] || i === LEGS.length - 1) {
      const a = PATROL[i], b = PATROL[i + 1], t = Math.min(1, s / LEGS[i]);
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    s -= LEGS[i];
  }
  throw new Error('unreachable');
}

const LZ = ZONES.done, FAR: P = [LZ[0] + 120, LZ[1] - 10], CYCLE = 40;
const ease = (p: number) => p * p * (3 - 2 * p);

/** The helicopter over a 40 s cycle: away 10 s, flying in 10 s, landed on the landing zone 12 s, flying out 8 s. Always above the ground. */
export function heliAt(t: number): { x: number; y: number; z: number; heading: number; phase: 'away' | 'in' | 'landed' | 'out'; rotor: boolean } {
  const c = ((t % CYCLE) + CYCLE) % CYCLE, toward = Math.atan2(LZ[0] - FAR[0], LZ[1] - FAR[1]);
  const at = (x: number, z: number, clear: number, heading: number, phase: 'away' | 'in' | 'landed' | 'out') => ({ x, z, y: heightAt(x, z) + clear, heading, phase, rotor: phase !== 'away' });
  if (c < 10) return at(FAR[0], FAR[1], 40, toward, 'away');
  if (c < 20) { const p = ease((c - 10) / 10); return at(FAR[0] + (LZ[0] - FAR[0]) * p, FAR[1] + (LZ[1] - FAR[1]) * p, 40 * (1 - p) * (1 - p) + 0.4, toward, 'in'); }
  if (c < 32) return at(LZ[0], LZ[1], 0.4, toward, 'landed');
  const p = ease((c - 32) / 8);
  return at(LZ[0] + (FAR[0] - LZ[0]) * p, LZ[1] + (FAR[1] - LZ[1]) * p, 0.4 + 40 * p * p, toward + Math.PI, 'out');
}
