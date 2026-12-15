import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Ticket } from '../../tickets.ts';
import { nearest } from '../legend.ts';
import { slots, stationFor, tint } from '../model.ts';
import { roleFor } from '../roles.ts';
import { Person } from './Person.tsx';
import { ENTRANCE } from './path.ts';

type Member = { ticket: Ticket; target: [number, number]; leaving: boolean; index: number };

export function Crew({ pool, projects, onPick, labels = true }: { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void; labels?: boolean }) {
  const [crew, setCrew] = useState<Map<string, Member>>(new Map());
  const allowed = useRef(new Set<string>()), clock = useRef(0);
  useEffect(() => {
    const at = slots(pool);
    setCrew((prev) => {
      const next = new Map<string, Member>();
      for (const t of pool) { const s = at.get(t.id)!; next.set(t.id, { ticket: t, target: stationFor(s.state, s.index), leaving: false, index: s.index }); }
      for (const [id, m] of prev) if (!next.has(id)) next.set(id, { ...m, target: ENTRANCE, leaving: true });
      return next;
    });
  }, [pool]);
  // About four times a second, pick the 12 agents nearest the camera; only those show a tag.
  useFrame(({ camera }, dt) => {
    clock.current += dt; if (clock.current < 0.25) return; clock.current = 0;
    const items = [...crew].filter(([, m]) => !m.leaving).map(([id, m]) => ({ id, x: m.target[0], z: m.target[1] }));
    allowed.current = new Set(nearest(items, [camera.position.x, camera.position.z], 12).map((i) => i.id));
  });
  return (
    <>
      {[...crew].map(([id, m]) => (
        <group key={id} onClick={() => !m.leaving && onPick(m.ticket)}>
          <Person ticket={m.ticket} tint={tint(m.ticket.project, projects)} start={ENTRANCE} target={m.target} leaving={m.leaving} role={roleFor(m.ticket.state, m.index)} labels={labels} tagOk={allowed}
            onGone={() => setCrew((c) => { const n = new Map(c); n.delete(id); return n; })} />
        </group>
      ))}
    </>
  );
}
