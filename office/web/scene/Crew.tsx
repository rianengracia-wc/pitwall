import { useEffect, useState } from 'react';
import type { Ticket } from '../../tickets.ts';
import { slots, stationFor, tint } from '../model.ts';
import { Person } from './Person.tsx';

export const ENTRANCE: [number, number] = [-24, 3];
type Member = { ticket: Ticket; target: [number, number]; leaving: boolean };

export function Crew({ pool, projects, onPick }: { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void }) {
  const [crew, setCrew] = useState<Map<string, Member>>(new Map());
  useEffect(() => {
    const at = slots(pool);
    setCrew((prev) => {
      const next = new Map<string, Member>();
      for (const t of pool) { const s = at.get(t.id)!; next.set(t.id, { ticket: t, target: stationFor(s.state, s.index), leaving: false }); }
      for (const [id, m] of prev) if (!next.has(id)) next.set(id, { ...m, target: ENTRANCE, leaving: true });
      return next;
    });
  }, [pool]);
  return (
    <>
      {[...crew].map(([id, m]) => (
        <group key={id} onClick={() => !m.leaving && onPick(m.ticket)}>
          <Person ticket={m.ticket} tint={tint(m.ticket.project, projects)} start={ENTRANCE} target={m.target} leaving={m.leaving}
            onGone={() => setCrew((c) => { const n = new Map(c); n.delete(id); return n; })} />
        </group>
      ))}
    </>
  );
}
