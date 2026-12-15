export const CYCLE = 90;
const SPEED = 4, PATROL = 60, HIT = 2, BURN = 20;

/** The patrol tank over a 90 s cycle: patrols 60 s, is hit for 2 s, burns for 20 s, then patrols 8 s before the cycle repeats. */
export function tankState(t: number): 'patrol' | 'hit' | 'burning' {
  const c = ((t % CYCLE) + CYCLE) % CYCLE;
  return c < PATROL ? 'patrol' : c < PATROL + HIT ? 'hit' : c < PATROL + HIT + BURN ? 'burning' : 'patrol';
}

/** Distance travelled along the patrol: it only advances while patrolling, so it stops where it was hit. */
export function tankDistance(t: number): number {
  const n = Math.floor(t / CYCLE), c = t - n * CYCLE, moving = PATROL + (CYCLE - PATROL - HIT - BURN);
  const within = c < PATROL ? c : c < PATROL + HIT + BURN ? PATROL : PATROL + (c - PATROL - HIT - BURN);
  return SPEED * (n * moving + within);
}
