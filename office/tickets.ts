export type State = 'planned' | 'in-progress' | 'waiting' | 'needs-you' | 'done';
export type Ticket = { id: string; project: string; title: string; state: State; prUrl?: string; workerAlive: boolean; fixRound?: number; since?: number; waitNote?: string; stale?: boolean; ci?: 'pass' | 'fail' };

export const STALE_MS = 24 * 60 * 60 * 1000;   // waiting longer than this is flagged stale

type Item = { uid: string; owner?: { name?: string }; title: string; status: string; description?: string | null; links?: { kind: string; ref: string }[]; wait?: { text?: string; at?: number } | null; updatedAt?: number };
type Worker = { dispatchId: string; liveness: string; state?: string };

const FROM_STATUS: Record<string, State> = {
  planned: 'planned', 'in-progress': 'in-progress', waiting: 'waiting', 'needs-you': 'needs-you', done: 'done', canceled: 'done',
};

export function toTickets(items: unknown[], workers: unknown[], now = Date.now()): Ticket[] {
  const alive = new Set((workers as Worker[]).filter((w) => w.liveness === 'live' && w.state !== 'succeeded' && w.state !== 'failed').map((w) => w.dispatchId));
  return (items as Item[]).map((i) => {
    const links = i.links ?? [];
    const pr = links.find((l) => l.kind === 'pr')?.ref;
    const workerAlive = links.some((l) => l.kind === 'dispatch' && alive.has(l.ref));
    const status = i.status.replace(/_/g, '-');
    const round = i.description?.match(/fix round (\d+)/i)?.[1];
    const since = (status === 'waiting' ? i.wait?.at : undefined) ?? i.updatedAt;
    return {
      id: i.uid,
      project: i.owner?.name?.replace(/ bot$/i, '') || 'unknown',
      title: i.title,
      state: FROM_STATUS[status] ?? 'in-progress',
      prUrl: pr && (/^https?:\/\//.test(pr) ? pr : /^[\w.-]+\/[\w.-]+#\d+$/.test(pr) ? pr.replace('#', '/pull/').replace(/^/, 'https://github.com/') : undefined),
      workerAlive,
      fixRound: round ? Number(round) : undefined,
      // items carry no status-changed time: a wait's start for waiting items, else the last update
      since,
      stale: status === 'waiting' && since !== undefined && now - since > STALE_MS,
      waitNote: status === 'waiting' ? i.wait?.text?.split('\n')[0] : undefined,
    };
  });
}
