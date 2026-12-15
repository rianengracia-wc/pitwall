import type { Ticket } from '../../tickets.ts';
import { STATE_COLOR } from '../colors.ts';
import { PLACES } from '../legend.ts';
import { ORDER } from '../model.ts';

export function Hud({ pool }: { pool: Ticket[] }) {
  return (
    <div className="hud">
      {ORDER.map((s) => {
        const n = pool.filter((t) => t.state === s).length;
        return <div key={s} className="stat" title={`${PLACES[s].name}: ${PLACES[s].plain}`} style={{ borderLeftColor: STATE_COLOR[s], opacity: n ? 1 : 0.6 }}><b>{n}</b><span>{s.replace('-', ' ')}</span></div>;
      })}
    </div>
  );
}
