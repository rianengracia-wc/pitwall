import type { State, Ticket } from '../tickets.ts';
import { STATE_COLOR } from './colors.ts';

export const PLACES: Record<State, { name: string; plain: string }> = {
  planned: { name: 'COMMAND POST', plain: 'planning' }, 'in-progress': { name: 'SUPPLY YARD', plain: 'in progress' }, fixing: { name: 'REPAIR DEPOT', plain: 'fixing' },
  qa: { name: 'QA RANGE', plain: 'testing' }, 'pr-open': { name: 'CHECKPOINT', plain: 'in review' }, waiting: { name: 'REST AREA', plain: 'in review / waiting' },
  'needs-you': { name: 'ALERT MAST', plain: 'needs you' }, done: { name: 'LANDING ZONE', plain: 'shipped' },
};

const STATES = Object.keys(STATE_COLOR) as State[];

export function summarize(tickets: Ticket[]): Record<State, { count: number; alive: number }> {
  const out = Object.fromEntries(STATES.map((s) => [s, { count: 0, alive: 0 }])) as Record<State, { count: number; alive: number }>;
  for (const t of tickets) { out[t.state].count++; if (t.workerAlive) out[t.state].alive++; }
  return out;
}

export type FeedItem = { id: string; text: string; state: State; ticketId: string };

/** Plain-language lines for what changed between two polls. Empty on first load (prev is null) and when nothing changed. */
export function feedFor(prev: Ticket[] | null, next: Ticket[], seq = 0): FeedItem[] {
  if (!prev) return [];
  const before = new Map(prev.map((t) => [t.id, t])), out: FeedItem[] = [];
  const item = (t: Ticket, text: string): FeedItem => ({ id: `${seq}:${t.id}`, text, state: t.state, ticketId: t.id });   // seq makes each poll's lines unique, so a ticket that returns to an earlier state is not dropped
  for (const t of next) {
    const p = before.get(t.id), place = PLACES[t.state];
    if (!p) out.push(item(t, `${t.title} appeared at ${place.name}`));
    else if (p.state !== t.state) out.push(item(t, `${t.title} moved to ${place.name} (${place.plain})`));
    else if (t.state === 'fixing' && (t.fixRound ?? 0) > (p.fixRound ?? 0)) out.push(item(t, `CI failed on ${t.title}: round ${t.fixRound}, raiders at ${PLACES.fixing.name}`));
  }
  return out;
}

/** New lines first, capped, skipping any id already shown. */
export function pushFeed(feed: FeedItem[], items: FeedItem[], max = 8): FeedItem[] {
  const seen = new Set(feed.map((i) => i.id));
  return [...items.filter((i) => !seen.has(i.id)).reverse(), ...feed].slice(0, max);
}

/** How visible a label is at a camera distance: 1 near, 0 far. Zone labels last to 400; agent tags are gone past 90. */
export function labelFade(distance: number, kind: 'zone' | 'agent'): number {
  const [full, none] = kind === 'zone' ? [280, 400] : [50, 90];
  return Math.max(0, Math.min(1, (none - distance) / (none - full)));
}

export function nearest<T extends { x: number; z: number }>(items: T[], from: [number, number], n: number): T[] {
  return [...items].sort((a, b) => Math.hypot(a.x - from[0], a.z - from[1]) - Math.hypot(b.x - from[0], b.z - from[1])).slice(0, n);
}
