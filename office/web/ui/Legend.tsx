import { STATE_COLOR } from '../colors.ts';
import { PLACES } from '../legend.ts';
import type { State } from '../../tickets.ts';

const STATES = Object.keys(STATE_COLOR) as State[];

export function Legend({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="legend" onClick={onClose}>
      <h4>Legend <small>(L to close)</small></h4>
      {STATES.map((s) => <div key={s} className="row2"><i style={{ background: STATE_COLOR[s] }} /><b>{PLACES[s].name}</b><span>{PLACES[s].plain}</span></div>)}
      <p>A ring around a place: bright when it has tickets. A beam above it: something is active there. A teal dot in the ticket panel: a worker is alive. Agent tags show for the nearest agents; zoom in for full titles.</p>
    </div>
  );
}
