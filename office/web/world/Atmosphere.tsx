import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import type { Mesh, PointLight } from 'three';
import { OBSTACLES, ZONES } from './layout.ts';
import { Fire, Smoke } from './Fire.tsx';

const camp = ZONES.waiting, depot = ZONES.fixing;
const wrecks = OBSTACLES.filter((o) => o.kind === 'wreck');
const HORIZON: [number, number][] = [[-140, -96], [128, -98], [-146, 10], [146, -20]];   // on land: the south edge is sea now

// Distant flashes: now and then a bright burst on the horizon lights the ground for a moment.
function Flashes() {
  const lamp = useRef<PointLight>(null), at = useRef({ next: 3, start: -1, x: 0, z: -90 });
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, f = at.current;
    if (t > f.next) { f.start = t; f.next = t + 5 + Math.random() * 9; f.x = (Math.random() - 0.5) * 260; f.z = -95 + Math.random() * 8; lamp.current?.position.set(f.x, 30, f.z); }
    const age = t - f.start; if (lamp.current) lamp.current.intensity = age >= 0 && age < 0.5 ? 1800 * (1 - age / 0.5) : 0;
  });
  return <pointLight ref={lamp} color="#ffd9a0" distance={220} decay={1.4} intensity={0} />;
}

// Tracer streaks: a few short bright lines crossing the far sky, each on its own timer.
function Tracers() {
  const bars = useRef<(Mesh | null)[]>([]);
  useFrame(({ clock }) => bars.current.forEach((m, i) => {
    if (!m) return;
    const t = ((clock.elapsedTime * 0.5 + i * 0.37) % 3.2) / 0.5;      // a 0.5 s flight, then a pause
    m.visible = t < 1;
    m.position.set(-100 + i * 38 + t * 50, 14 + Math.sin(t * Math.PI) * 14, -92 + i * 2);
    m.rotation.set(0, 0, Math.atan2(Math.cos(t * Math.PI) * 14 * Math.PI, 50));
  }));
  return <>{Array.from({ length: 7 }, (_, i) => <mesh key={i} ref={(m) => { bars.current[i] = m; }}><boxGeometry args={[3, 0.12, 0.12]} /><meshBasicMaterial color="#ffb347" toneMapped={false} /></mesh>)}</>;
}

export function Atmosphere() {
  return (
    <>
      {wrecks.slice(0, 2).map((w, i) => <Fire key={i} x={w.x} z={w.z} y={2.4} size={1.2} light={i === 0} />)}
      <Fire x={camp[0]} z={camp[1] + 10.4} size={0.9} light /><Fire x={camp[0] + 9.5} z={camp[1] - 4} y={0.9} size={0.5} />
      <Fire x={depot[0] - 10} z={depot[1] - 3.4} y={1.6} size={0.8} light />
      {HORIZON.map(([x, z], i) => <group key={i}><Fire x={x} z={z} size={3} /><Smoke at={[x, 6, z]} size={16} rise={60} count={14} speed={0.02} color="#1f1b18" /></group>)}
      <Sparkles count={220} scale={[300, 14, 200]} size={3.4} speed={0.5} color="#ff9a45" position={[0, 8, 0]} />
      <Flashes /><Tracers />
    </>
  );
}
