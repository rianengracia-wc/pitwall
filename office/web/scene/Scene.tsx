import { useEffect, useMemo, useRef, type ElementRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Ticket } from '../../tickets.ts';
import { slots, stationFor } from '../model.ts';
import { CameraRig, HOME, goalAt } from './CameraRig.tsx';
import { Crew } from './Crew.tsx';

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
      {/* placeholder ground until the terrain lands in the next task */}
      <color attach="background" args={['#3b312a']} />
      <hemisphereLight args={['#c8d8ea', '#33475c', 1.6]} />
      <directionalLight position={[-20, 30, 20]} intensity={1.6} castShadow={high} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 4, 0]} receiveShadow><planeGeometry args={[300, 200]} /><meshStandardMaterial color="#5a4a3a" /></mesh>
      <Crew pool={pool} projects={projects} onPick={onPick} />
      <OrbitControls ref={ctl} target={HOME.target.toArray()} maxPolarAngle={Math.PI / 2.2} onStart={() => { live.current = false; }} />
      <CameraRig ctl={ctl} goal={goal} live={live} />
    </Canvas>
  );
}
