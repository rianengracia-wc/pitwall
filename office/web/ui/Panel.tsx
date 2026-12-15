import type { CSSProperties } from 'react';
import type { Ticket } from '../../tickets.ts';
import { tint } from '../model.ts';
import { STATE_COLOR } from '../colors.ts';

export function Panel({ pool, projects, onPick }: { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void }) {
  const groups = projects.filter((p) => pool.some((t) => t.project === p));
  if (!groups.length) return null;
  return (
    <div className="panel">
      {groups.map((p) => {
        const rows = pool.filter((t) => t.project === p);
        return (
          <div key={p}>
            <h3 style={{ '--sw': tint(p, projects) } as CSSProperties}><span>{p}</span><span>{rows.length}</span></h3>
            {rows.map((t) => (
              <div key={t.id} className="row" onClick={() => onPick(t)}>
                <span className="badge" style={{ background: STATE_COLOR[t.state], color: '#0F1923' }}>{t.state.replace('-', ' ')}</span><span className="t">{t.title}</span><span className={`dot${t.workerAlive ? ' on' : ''}`} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
