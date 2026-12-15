import type { State, Ticket } from '../tickets.ts';
import { ZONES, OBSTACLES } from './world/layout.ts';
import { isWater, slopeAt } from './world/terrain.ts';

export { ZONES };
export const DONE_CAP = 8;
export const ORDER: State[] = ['planned', 'in-progress', 'waiting', 'needs-you', 'done'];
// Project colours: none of these is a state colour (see colors.ts), so a colour on a tag or panel header never reads as a state.
export const PALETTE = ['#F2EFE6', '#C08457', '#E5989B', '#9A8C98', '#D4E157', '#6D597A'];

export function slots(tickets: Ticket[]): Map<string, { state: State; index: number }> {
  const next: Partial<Record<State, number>> = {}, out = new Map<string, { state: State; index: number }>();
  for (const t of tickets) { const index = next[t.state] ?? 0; next[t.state] = index + 1; out.set(t.id, { state: t.state, index }); }
  return out;
}

// Each position offers dry, gentle, obstacle-free spots on a grid around its centre, nearest first.
// shortcut: with more agents than free spots they share spots; upgrade if a position ever needs more than ~30 agents
const STATIONS = Object.fromEntries((Object.keys(ZONES) as State[]).map((s) => {
  const [cx, cz] = ZONES[s], all: [number, number][] = [];
  for (let gz = -4; gz <= 4; gz++) for (let gx = -4; gx <= 4; gx++) { const p: [number, number] = [cx + gx * 2.4, cz + gz * 2]; if (Math.hypot(p[0] - cx, p[1] - cz) <= 9) all.push(p); }
  const d = (p: [number, number]) => Math.hypot(p[0] - cx, p[1] - cz);
  all.sort((a, b) => d(a) - d(b) || a[1] - b[1] || a[0] - b[0]);
  const free = all.filter((p) => !isWater(p[0], p[1]) && slopeAt(p[0], p[1]) < 0.45 && OBSTACLES.every((o) => Math.hypot(p[0] - o.x, p[1] - o.z) >= o.r + 0.8));
  return [s, free.length ? free : [[cx, cz] as [number, number]]];
})) as Record<State, [number, number][]>;

export const stationFor = (state: State, index: number): [number, number] => STATIONS[state][index % STATIONS[state].length];

const STEP: Record<State, 0 | 1 | 2 | 3> = { planned: 0, 'in-progress': 1, waiting: 2, 'needs-you': 2, done: 3 };
export const stepOf = (s: State) => STEP[s];

export const tint = (project: string, projects: string[]) => PALETTE[Math.max(0, projects.indexOf(project)) % PALETTE.length];

export type Who = 'all' | 'needs-you' | 'waiting';

export function applyFilter(tickets: Ticket[], project: string, who: Who = 'all'): Ticket[] {
  let done = 0;
  return tickets.filter((t) => (project === 'all' || t.project === project) && (who === 'all' || t.state === who) && (t.state !== 'done' || ++done <= DONE_CAP));
}
