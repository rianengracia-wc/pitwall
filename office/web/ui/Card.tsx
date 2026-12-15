import type { CSSProperties } from 'react';
import type { Ticket } from '../../tickets.ts';
import { stepOf, tint } from '../model.ts';
import { STATE_COLOR } from '../colors.ts';

const STEPS = ['planned', 'in progress', 'qa', 'PR', 'done'];

export function Card({ ticket, projects }: { ticket: Ticket | null; projects: string[] }) {
  if (!ticket) return null;
  const at = stepOf(ticket.state);
  return (
    <div className="card" style={{ '--sw': STATE_COLOR[ticket.state] } as CSSProperties}>
      <h2>{ticket.title}</h2>
      <p><i className="proj" style={{ background: tint(ticket.project, projects) }} /> {ticket.project}</p>
      <div className="steps">{STEPS.map((n, k) => <div key={n} className={`step${k === at ? ' on' : ''}`}>{n}</div>)}</div>
      <p>{ticket.state.replace('-', ' ')}{ticket.fixRound ? ` · fix round ${ticket.fixRound}` : ''}</p>
      <p><span className={`dot${ticket.workerAlive ? ' on' : ''}`} /> {ticket.workerAlive ? 'worker active' : 'no worker'}</p>
      {ticket.prUrl && <a className="btn" href={ticket.prUrl} target="_blank" rel="noopener noreferrer">Open PR</a>}
    </div>
  );
}
