import type { State } from '../tickets.ts';

export type Rect = { x: number; z: number; w: number; d: number };

// Footprints of the furniture in each room (kept in step with scene/Sets.tsx) so no agent is placed inside one.
const desks: Rect[] = [-9.4, -7, -4.6].flatMap((x) => [-5.9, -3.9, -1.9].map((z) => ({ x, z: z + 0.95, w: 1.9, d: 0.7 })));
export const PROPS: Partial<Record<State, Rect[]>> = {
  planned: [{ x: -14, z: -3.2, w: 3.4, d: 1.3 }],
  building: desks,
  fixing: [{ x: -7, z: 7.7, w: 5.6, d: 0.7 }, { x: -9.7, z: 7.9, w: 0.9, d: 0.9 }, { x: -4.3, z: 7.9, w: 0.9, d: 0.9 }],
  qa: [{ x: -0.2, z: -4.9, w: 0.1, d: 6.4 }, { x: 2.2, z: -4.9, w: 0.1, d: 6.4 }],
  'pr-open': [{ x: -0.8, z: 2.55, w: 0.35, d: 0.35 }, { x: 2.8, z: 2.55, w: 0.35, d: 0.35 }],
  waiting: [{ x: 9, z: 7.9, w: 4.6, d: 0.7 }, { x: 11.9, z: 5, w: 0.7, d: 3.6 }],
  done: [{ x: 16, z: -3.8, w: 6, d: 1.6 }],
};
