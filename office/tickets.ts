export type State = 'planned' | 'building' | 'fixing' | 'qa' | 'pr-open' | 'waiting' | 'needs-you' | 'done';
export type Ticket = { id: string; project: string; title: string; state: State; prUrl?: string; workerAlive: boolean; fixRound?: number };

type Item = { uid: string; owner?: { name?: string }; title: string; status: string; description?: string | null; links?: { kind: string; ref: string }[] };
type Worker = { dispatchId: string; liveness: string };

const STATES = new Set<string>(['planned', 'building', 'fixing', 'qa', 'pr-open', 'waiting', 'needs-you', 'done']);
const FROM_STATUS: Record<string, State> = {
  planned: 'planned', 'in-progress': 'building', waiting: 'waiting', 'needs-you': 'needs-you', done: 'done', canceled: 'done',
};

export function toTickets(items: unknown[], workers: unknown[]): Ticket[] {
  const alive = new Set((workers as Worker[]).filter((w) => w.liveness !== 'exited').map((w) => w.dispatchId));
  return (items as Item[]).map((i) => {
    const m = i.title.match(/^\[([a-z-]+)\]\s*/);
    const prefixed = m && STATES.has(m[1]) ? (m[1] as State) : undefined;
    const links = i.links ?? [];
    const pr = links.find((l) => l.kind === 'pr')?.ref;
    const round = i.description?.match(/fix round (\d+)/i)?.[1];
    return {
      id: i.uid,
      project: i.owner?.name?.replace(/ bot$/i, '') || 'unknown',
      title: prefixed ? i.title.slice(m![0].length) : i.title,
      state: prefixed ?? FROM_STATUS[i.status.replace(/_/g, '-')] ?? 'building',
      prUrl: pr && (/^https?:\/\//.test(pr) ? pr : /^[\w.-]+\/[\w.-]+#\d+$/.test(pr) ? pr.replace('#', '/pull/').replace(/^/, 'https://github.com/') : undefined),
      workerAlive: links.some((l) => l.kind === 'dispatch' && alive.has(l.ref)),
      fixRound: round ? Number(round) : undefined,
    };
  });
}
