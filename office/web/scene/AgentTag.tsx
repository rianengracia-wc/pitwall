import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Group } from 'three';
import type { Ticket } from '../../tickets.ts';
import { STATE_COLOR } from '../colors.ts';
import { labelFade } from '../legend.ts';

const short = (s: string) => (s.length > 14 ? `${s.slice(0, 13)}…` : s);

// The name tag over an agent: state-coloured edge, a project dot, faded by camera distance, only for the nearest agents, full title only up close.
export function AgentTag({ ticket, tint, y, at, labels = true, tagOk }: { ticket: Ticket; tint: string; y: number; at: RefObject<Group | null>; labels?: boolean; tagOk?: RefObject<Set<string>> }) {
  const el = useRef<HTMLDivElement>(null);
  useFrame(({ camera }) => {
    const g = at.current, e = el.current;
    if (!g || !e) return;
    const d = camera.position.distanceTo(g.position), op = labels && (!tagOk || tagOk.current.has(ticket.id)) ? labelFade(d, 'agent') : 0;
    e.style.opacity = String(op); e.style.display = op < 0.02 ? 'none' : 'block'; e.dataset.near = d < 28 ? '1' : '0';
  });
  return (
    <Html position={[0, y, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={el} className="tag" data-near="0" style={{ borderLeftColor: STATE_COLOR[ticket.state] }}>
        <i className="proj" style={{ background: tint }} /><span className="full">{ticket.title}</span><span className="short">{short(ticket.title)}</span>
      </div>
    </Html>
  );
}
