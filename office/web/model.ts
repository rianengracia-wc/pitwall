import type { State, Ticket } from '../tickets.ts';
import { WALLS } from './scene/path.ts';
import { PROPS, type Rect } from './props.ts';

export const ZONES: Record<State, [x: number, z: number]> = {
  planned: [-14, -4], building: [-7, -4], fixing: [-7, 5], qa: [1, -4], 'pr-open': [1, 5], waiting: [9, 5], 'needs-you': [9, -4], done: [16, 0],
};
export const DONE_CAP = 8;
export const ORDER: State[] = ['planned', 'building', 'fixing', 'qa', 'pr-open', 'waiting', 'needs-you', 'done'];
export const PALETTE = ['#FF4655', '#17E0B5', '#FFD34E', '#5B8DEF', '#C77DFF', '#FF9F43'];

export function slots(tickets: Ticket[]): Map<string, { state: State; index: number }> {
  const next: Partial<Record<State, number>> = {}, out = new Map<string, { state: State; index: number }>();
  for (const t of tickets) { const index = next[t.state] ?? 0; next[t.state] = index + 1; out.set(t.id, { state: t.state, index }); }
  return out;
}

// Each room offers a 3x3 grid plus a second layer shifted 0.6; spots touching a wall or a prop are dropped.
// shortcut: with more agents than free spots they share spots; upgrade if a room ever needs more than ~10 agents
const near = (p: [number, number], r: Rect, m: number) => Math.abs(p[0] - r.x) < r.w / 2 + m && Math.abs(p[1] - r.z) < r.d / 2 + m;
const STATIONS = Object.fromEntries((Object.keys(ZONES) as State[]).map((s) => {
  const [x, z] = ZONES[s];
  const all = [0, 1].flatMap((layer) => Array.from({ length: 9 }, (_, k): [number, number] => [x - 2.4 + (k % 3) * 2.4 + layer * 0.6, z - 1.9 + Math.floor(k / 3) * 2 + layer * 0.5]));
  const free = all.filter((p) => ![...WALLS, ...(PROPS[s] ?? [])].some((r) => near(p, r, 0.45)));
  return [s, free.length ? free : all.slice(0, 1)];
})) as Record<State, [number, number][]>;

export const stationFor = (state: State, index: number): [number, number] => STATIONS[state][index % STATIONS[state].length];

const STEP: Record<State, 0 | 1 | 2 | 3 | 4> = { planned: 0, building: 1, fixing: 1, qa: 2, 'pr-open': 3, waiting: 3, 'needs-you': 3, done: 4 };
export const stepOf = (s: State) => STEP[s];

export const tint = (project: string, projects: string[]) => PALETTE[Math.max(0, projects.indexOf(project)) % PALETTE.length];

export function applyFilter(tickets: Ticket[], project: string): Ticket[] {
  let done = 0;
  return tickets.filter((t) => (project === 'all' || t.project === project) && (t.state !== 'done' || ++done <= DONE_CAP));
}
