import { LOOP_LEN, loopAt } from './vehicles.ts';
import { RIVER } from './terrain.ts';

type Pose = { x: number; z: number; heading: number };

/** The destroyer patrols the sea along z = 95 from x = -60 to x = 120 and back, 2.5 units per second. */
export function destroyerAt(t: number): Pose {
  const u = (((t * 2.5) % 360) + 360) % 360, s = u <= 180 ? u : 360 - u;
  return { x: -60 + s, z: 95, heading: u <= 180 ? Math.PI / 2 : -Math.PI / 2 };
}

const BOAT = RIVER.slice(1, 5), BOAT_LEGS = BOAT.slice(1).map((p, i) => Math.hypot(p[0] - BOAT[i][0], p[1] - BOAT[i][1])), BOAT_LEN = BOAT_LEGS.reduce((a, b) => a + b, 0);
/** The gunboat runs up and down the river centreline between the second and fifth river points, 4 units per second. */
export function gunboatAt(t: number): Pose {
  const u = (((t * 4) % (2 * BOAT_LEN)) + 2 * BOAT_LEN) % (2 * BOAT_LEN), fwd = u <= BOAT_LEN;
  let s = fwd ? u : 2 * BOAT_LEN - u;
  for (let i = 0; i < BOAT_LEGS.length; i++) {
    if (s <= BOAT_LEGS[i] || i === BOAT_LEGS.length - 1) {
      const a = BOAT[i], b = BOAT[i + 1], k = Math.min(1, s / BOAT_LEGS[i]), h = Math.atan2(b[0] - a[0], b[1] - a[1]);
      return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, heading: fwd ? h : h + Math.PI };
    }
    s -= BOAT_LEGS[i];
  }
  throw new Error('unreachable');
}

/** Two jets cross the map west to east every 45 seconds, 6 units apart, at least 40 above any ground; visible only during the 14 second crossing. */
export function jetAt(t: number, k: 0 | 1): Pose & { y: number; visible: boolean } {
  const c = ((t % 45) + 45) % 45, p = Math.min(1, c / 14);
  return { x: -200 + 400 * p, y: 80 + k * 2, z: -20 + 6 * k, heading: Math.PI / 2, visible: c < 14 };
}

/** Convoy vehicle k (0 to 3) on the patrol road loop, travelling the opposite way to the tank, 9 units behind the one in front. */
export function convoyAt(d: number, k: number): Pose {
  const p = loopAt(LOOP_LEN - d - k * 9);
  return { x: p.x, z: p.z, heading: p.heading + Math.PI };
}
