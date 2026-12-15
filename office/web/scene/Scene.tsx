import { useEffect, useMemo, useRef, type ElementRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Ticket } from '../../tickets.ts';
import { slots, stationFor } from '../model.ts';
import { CameraRig, HOME, goalAt } from './CameraRig.tsx';
import { Crew } from './Crew.tsx';
import { Environment } from './Environment.tsx';
import { Sets } from './Sets.tsx';

type Props = { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void; focus: Ticket | null; resets: number; high: boolean };

export function Scene({ pool, projects, onPick, focus, resets, high }: Props) {
  const ctl = useRef<ElementRef<typeof OrbitControls>>(null), live = useRef(true);
  const goal = useMemo(() => {
    const s = focus && slots(pool).get(focus.id);
    return s ? goalAt(...stationFor(s.state, s.index)) : resets ? HOME : null;
  }, [focus, resets, pool]);
  useEffect(() => { live.current = true; }, [focus?.id, resets]);   // the id, not the object: every poll returns new ticket objects
  return (
    <Canvas shadows={high} camera={{ position: HOME.pos.toArray(), fov: 40 }} style={{ position: 'fixed', inset: 0 }}>
      <Environment high={high} />
      <Sets tickets={pool} />
      <Crew pool={pool} projects={projects} onPick={onPick} />
      <OrbitControls ref={ctl} target={HOME.target.toArray()} maxPolarAngle={Math.PI / 2.2} onStart={() => { live.current = false; }} />
      <CameraRig ctl={ctl} goal={goal} live={live} />
    </Canvas>
  );
}
