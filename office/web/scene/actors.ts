import type { State } from '../../tickets.ts';

export type Pose = 'type' | 'hammer' | 'aim' | 'point' | 'wave' | 'cheer' | 'stand' | 'rest';

export function stepToward(pos: [number, number], target: [number, number], dt: number, speed: number) {
  const dx = target[0] - pos[0], dz = target[1] - pos[1], dist = Math.hypot(dx, dz);
  if (dist <= 0.08) return { pos: target, arrived: true, heading: Math.atan2(dx, dz) };
  const k = Math.min(dist, speed * dt) / dist;
  return { pos: [pos[0] + dx * k, pos[1] + dz * k] as [number, number], arrived: false, heading: Math.atan2(dx, dz) };
}

// shortcut: a stopped worker "rests" in every working state, only done and needs-you act without one; revisit if idle workers should look busy
export function poseFor(state: State, alive: boolean): Pose {
  if (state === 'done') return 'cheer';
  if (state === 'needs-you') return 'wave';
  if (!alive) return 'rest';
  return ({ 'in-progress': 'type', fixing: 'hammer', qa: 'aim', planned: 'point' } as Partial<Record<State, Pose>>)[state] ?? 'stand';
}
