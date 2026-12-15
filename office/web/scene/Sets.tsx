import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh, MeshBasicMaterial } from "three";
import type { Ticket } from '../../tickets.ts';
import { ZONES, stationFor } from '../model.ts';
import { Box, Sign, useText } from './kit.tsx';

const spin = (ref: React.RefObject<Mesh | null>, speed: number) => useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * speed; });

function Monitor({ at, text, on }: { at: [number, number, number]; text: string; on: boolean }) {
  const tex = useText(text, on ? '#17E0B5' : '#3a4a57', '#06222b');
  return (
    <group position={at}>
      <Box at={[0, 0, 0]} size={[1.05, 0.62, 0.06]} color="#10171d" />
      <mesh position={[0, 0, -0.04]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.96, 0.52]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

function Briefing() {
  const [x, z] = ZONES.planned, holo = useRef<Mesh>(null); spin(holo, 0.9);
  return (<>
    <Box at={[x, 0.4, z + 0.8]} size={[3.4, 0.8, 1.3]} color="#2c333a" />
    <Box at={[x, 0.82, z + 0.8]} size={[3.2, 0.04, 1.1]} color="#5B8DEF" glow="#5B8DEF" />
    <mesh ref={holo} position={[x, 1.8, z + 0.8]}><icosahedronGeometry args={[0.6, 1]} /><meshBasicMaterial color="#5B8DEF" wireframe toneMapped={false} /></mesh>
    <Sign at={[x, 4.55, -8.28]} text="Briefing" fg="#5B8DEF" />
  </>);
}

function Bays({ tickets }: { tickets: Ticket[] }) {
  const mine = tickets.filter((t) => t.state === 'building');
  return (<>
    {Array.from({ length: 9 }, (_, k) => {
      const [sx, sz] = stationFor('building', k), t = mine[k];
      return (
        <group key={k}>
          <Box at={[sx, 0.45, sz + 0.95]} size={[1.9, 0.9, 0.7]} color="#2c333a" />
          <Box at={[sx, 0.62, sz - 0.1]} size={[0.8, 0.12, 0.7]} color="#1b2630" /><Box at={[sx, 1.1, sz - 0.5]} size={[0.8, 0.9, 0.1]} color="#1b2630" />
          <Monitor at={[sx, 1.35, sz + 0.65]} text={t?.title ?? 'idle'} on={!!t} />
        </group>
      );
    })}
    <Sign at={[ZONES.building[0], 4.55, -8.28]} text="Build bay" />
  </>);
}

function Workshop() {
  const [x] = ZONES.fixing;
  return (<>
    <Box at={[x, 1.4, 8.2]} size={[5.8, 2.6, 0.2]} color="#202a33" />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} at={[x - 2.5 + (i % 6) * 1, 1.0 + Math.floor(i / 6) * 0.9, 8.06]} size={[0.7, 0.5, 0.06]} color="#FF9F43" glow="#FF9F43" />)}
    <Box at={[x, 0.45, 7.7]} size={[5.6, 0.9, 0.7]} color="#2c333a" />
    {[-2.7, 2.7].map((dx) => <mesh key={dx} position={[x + dx, 0.5, 7.9]} castShadow><cylinderGeometry args={[0.45, 0.45, 1, 14]} /><meshStandardMaterial color="#FF4655" roughness={0.6} /></mesh>)}
    <Sign at={[x, 1.5, 1.93]} text="Workshop" w={2.6} fg="#FF9F43" />
  </>);
}

function Range({ tickets }: { tickets: Ticket[] }) {
  const [x] = ZONES.qa, live = tickets.some((t) => t.state === 'qa' && t.workerAlive), mats = useRef<MeshBasicMaterial[]>([]);
  useFrame(({ clock }) => mats.current.forEach((m, i) => m?.color.set(live && Math.sin(clock.elapsedTime * 7 + i * 2) > 0.6 ? '#ffffff' : '#FF4655')));
  return (<>
    {[-1.4, 1, 3.4].map((tx, i) => (
      <mesh key={i} position={[tx, 1.7, -8.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.6, 0.6, 0.08, 24]} /><meshBasicMaterial ref={(m) => { if (m) mats.current[i] = m; }} color="#FF4655" toneMapped={false} /></mesh>
    ))}
    {[-0.2, 2.2].map((lx) => <Box key={lx} at={[lx, 0.2, -4.9]} size={[0.1, 0.4, 6.4]} color="#2c333a" glow="#FF4655" />)}
    <Sign at={[x, 4.55, -8.28]} text="QA range" fg="#FF4655" />
  </>);
}

function Gate() {
  const [x] = ZONES['pr-open'], beam = useRef<Mesh>(null);
  useFrame(({ clock }) => { if (beam.current) beam.current.position.z = 5.4 + Math.sin(clock.elapsedTime * 1.2) * 2.2; });
  return (<>
    {[-0.8, 2.8].map((px) => <Box key={px} at={[px, 1.5, 2.55]} size={[0.35, 3, 0.35]} color="#2c333a" />)}
    <Box at={[x, 3.05, 2.55]} size={[3.95, 0.3, 0.35]} color="#17E0B5" glow="#17E0B5" />
    <mesh ref={beam} position={[x, 1.5, 5.4]}><planeGeometry args={[3.6, 2.8]} /><meshBasicMaterial color="#17E0B5" transparent opacity={0.22} side={2} depthWrite={false} toneMapped={false} /></mesh>
    <Sign at={[x, 1.5, 1.93]} text="PR gate" w={2.4} />
  </>);
}

function Lounge() {
  const [x] = ZONES.waiting;
  return (<>
    <Box at={[x, 0.25, 7.9]} size={[4.6, 0.5, 0.7]} color="#2c333a" /><Box at={[x, 0.55, 7.9]} size={[4.4, 0.1, 0.55]} color="#8aa0b4" glow="#8aa0b4" />
    <Box at={[11.9, 0.25, 5]} size={[0.7, 0.5, 3.6]} color="#2c333a" />
    <mesh position={[6.1, 0.9, 7.7]} castShadow><sphereGeometry args={[0.55, 12, 12]} /><meshStandardMaterial color="#17E0B5" roughness={0.9} /></mesh>
    <Sign at={[x, 1.5, 1.93]} text="Lounge" w={2.4} fg="#8aa0b4" />
  </>);
}

function Spike() {
  const [x, z] = ZONES['needs-you'], holo = useRef<Mesh>(null), ring = useRef<Mesh>(null); spin(holo, 1.4);
  useFrame(({ clock }) => { if (ring.current) ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.05); });
  return (<>
    <mesh ref={ring} position={[x, 0.15, z]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.3, 0.07, 8, 48]} /><meshBasicMaterial color="#FF4655" toneMapped={false} /></mesh>
    <mesh position={[x, 2.2, z - 2.8]}><cylinderGeometry args={[0.5, 0.5, 4.4, 16, 1, true]} /><meshBasicMaterial color="#FF4655" transparent opacity={0.15} depthWrite={false} toneMapped={false} /></mesh>
    <mesh ref={holo} position={[x, 2.4, z - 2.8]}><octahedronGeometry args={[0.7]} /><meshBasicMaterial color="#FF4655" wireframe toneMapped={false} /></mesh>
    <Sign at={[x, 4.55, -8.28]} text="Needs you" fg="#FF4655" />
  </>);
}

function Plaza() {
  const [x] = ZONES.done;
  return (<>
    <Box at={[x, 0.6, -3.8]} size={[2, 1.2, 1.6]} color="#ECE8E1" glow="#FFD34E" /><Box at={[x - 2, 0.4, -3.8]} size={[2, 0.8, 1.6]} color="#c9c4bc" /><Box at={[x + 2, 0.25, -3.8]} size={[2, 0.5, 1.6]} color="#c9c4bc" />
    {[x - 1.8, x + 1.8].map((sx) => <mesh key={sx} position={[sx, 4, -3.8]}><cylinderGeometry args={[0.2, 1.5, 8, 16, 1, true]} /><meshBasicMaterial color="#FFD34E" transparent opacity={0.12} depthWrite={false} toneMapped={false} /></mesh>)}
    <Box at={[x, 1.3, -6.2]} size={[0.15, 2.6, 0.15]} color="#2c333a" />
    <Sign at={[x, 2.9, -6.1]} text="Done" w={3} fg="#FFD34E" />
  </>);
}

export function Sets({ tickets }: { tickets: Ticket[] }) {
  return <group><Briefing /><Bays tickets={tickets} /><Workshop /><Range tickets={tickets} /><Gate /><Lounge /><Spike /><Plaza /></group>;
}

