import type { Ticket } from '../../tickets.ts';
import { ORDER } from '../model.ts';

export function Hud({ pool }: { pool: Ticket[] }) {
  return (
    <div className="hud">
      {ORDER.map((s) => {
        const n = pool.filter((t) => t.state === s).length;
        return <div key={s} className={`stat${n && s !== 'done' && s !== 'planned' ? ' hot' : ''}`}><b>{n}</b><span>{s.replace('-', ' ')}</span></div>;
      })}
    </div>
  );
}
