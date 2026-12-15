import { useEffect, useMemo, useRef, type ElementRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Vector3 } from 'three';
import type { Ticket } from '../../tickets.ts';
import { slots, stationFor } from '../model.ts';
import { Atmosphere } from '../world/Atmosphere.tsx';
import { Enemies } from '../world/Enemies.tsx';
import { Explosions } from '../world/Explosion.tsx';
import { Artillery, Firefight } from '../world/Firefight.tsx';
import { Sound } from '../world/Sound.tsx';
import { enemiesFor } from '../world/enemies.ts';
import { Obstacles } from '../world/Obstacles.tsx';
import { Bridge, Roads } from '../world/Roads.tsx';
import { Rings } from '../world/Rings.tsx';
import { Sets } from '../world/Sets.tsx';
import { Vehicles } from '../world/Vehicles.tsx';
import { ZoneLabels } from '../world/ZoneLabels.tsx';
import { summarize } from '../legend.ts';
import { Sky } from '../world/Sky.tsx';
import { Terrain } from '../world/Terrain.tsx';
import { Water } from '../world/Water.tsx';
import { CameraRig, HOME, goalAt, type Goal } from './CameraRig.tsx';
import { Crew } from './Crew.tsx';

export type Fly = { x: number; z: number; n: number };
type Props = { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void; focus: Ticket | null; fly: Fly | null; resets: number; high: boolean; labels: boolean; onGo: (x: number, z: number) => void };

// Dev aid: ?cam=px,py,pz,tx,ty,tz starts the camera there (used for screenshots).
function startGoal(): Goal {
  const q = new URLSearchParams(location.search).get('cam')?.split(',').map(Number);
  return q?.length === 6 && q.every(Number.isFinite) ? { pos: new Vector3(q[0], q[1], q[2]), target: new Vector3(q[3], q[4], q[5]) } : HOME;
}

// Dev aid: ?hide=fleet,vehicles,enemies,sets,obstacles,fire leaves those groups out, to find what covers a view.
const HIDE = new Set((new URLSearchParams(location.search).get('hide') ?? '').split(','));

export function Scene({ pool, projects, onPick, focus, fly, resets, high, labels, onGo }: Props) {
  const summary = useMemo(() => summarize(pool), [pool]), enemies = useMemo(() => enemiesFor(pool), [pool]);
  const ctl = useRef<ElementRef<typeof OrbitControls>>(null), live = useRef(true), start = useMemo(startGoal, []);
  const goal = useMemo(() => {
    const s = focus && slots(pool).get(focus.id);
    return s ? goalAt(...stationFor(s.state, s.index)) : fly ? goalAt(fly.x, fly.z) : resets ? HOME : null;
  }, [focus, fly, resets, pool]);
  useEffect(() => { live.current = true; }, [focus?.id, fly?.n, resets]);   // the id, not the object: every poll returns new ticket objects
  return (
    <Canvas shadows={high} camera={{ position: start.pos.toArray(), fov: 45, near: 0.3, far: 900 }} style={{ position: 'fixed', inset: 0 }}>
      <color attach="background" args={['#2a211b']} />{!HIDE.has('sky') && <Sky />}
      <fogExp2 attach="fog" args={['#6a5a4a', 0.0026]} />
      <hemisphereLight args={['#aab6c4', '#3a2f26', 0.8]} />
      <directionalLight position={[-60, 80, 50]} intensity={2.2} color="#ffb98a" castShadow={high} shadow-mapSize={[4096, 4096]} shadow-bias={-0.0003}
        shadow-camera-left={-170} shadow-camera-right={170} shadow-camera-top={120} shadow-camera-bottom={-120} shadow-camera-near={1} shadow-camera-far={400} />
      <Environment files="/war/sky.hdr" environmentIntensity={0.6} />
      {!HIDE.has('terrain') && <Terrain high={high} />}{!HIDE.has('water') && <Water />}{!HIDE.has('roads') && <><Roads /><Bridge /></>}{!HIDE.has('obstacles') && <Obstacles />}{!HIDE.has('sets') && <Sets tickets={pool} />}
      {high && <Atmosphere />}
      <Rings summary={summary} /><ZoneLabels summary={summary} onGo={onGo} visible={labels} />
      <Crew pool={pool} projects={projects} onPick={onPick} labels={labels} />
      {!HIDE.has('enemies') && <Enemies enemies={enemies} effects={high} />}
      {!HIDE.has('vehicles') && <Vehicles tickets={pool} high={high} />}
      {high && !HIDE.has('fire') && <><Firefight tickets={pool} enemies={enemies} /><Artillery /><Explosions /></>}
      <Sound />
      <OrbitControls ref={ctl} target={start.target.toArray()} minDistance={4} maxDistance={260} maxPolarAngle={Math.PI / 2.05} onStart={() => { live.current = false; }} />
      <CameraRig ctl={ctl} goal={goal} live={live} shakes={high} />
      {high && <EffectComposer multisampling={0}><Bloom luminanceThreshold={0.9} intensity={0.8} mipmapBlur /><Vignette offset={0.25} darkness={0.7} /></EffectComposer>}
    </Canvas>
  );
}
