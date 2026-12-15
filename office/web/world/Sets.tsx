import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { PointLight, Sprite } from 'three';
import type { Ticket } from '../../tickets.ts';
import { Sign } from '../scene/kit.tsx';
import { ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';
import { Prop } from './Prop.tsx';

// A block standing on the ground at world (x, z); `y` lifts it further (for things on tables).
function Blk({ x, z, w, h, d, color, glow, rot = 0, y = 0 }: { x: number; z: number; w: number; h: number; d: number; color: string; glow?: string; rot?: number; y?: number }) {
  return (
    <mesh position={[x, heightAt(x, z) + y + h / 2, z]} rotation-y={rot} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} roughness={0.85} metalness={0.2} emissive={glow ?? '#000000'} emissiveIntensity={glow ? 1.2 : 0} toneMapped={!glow} />
    </mesh>
  );
}
function Post({ x, z, text, fg = '#d9d2c0' }: { x: number; z: number; text: string; fg?: string }) {
  const y = heightAt(x, z);
  return <><Blk x={x} z={z} w={0.2} h={4.6} d={0.2} color="#2b2a26" /><Sign at={[x, y + 4.2, z + 0.16]} text={text} w={3.4} fg={fg} /></>;
}

function Headquarters() {
  const [cx, cz] = ZONES.planned, y = heightAt(cx, cz), blink = useRef<Sprite>(null);
  useFrame(({ clock }) => { if (blink.current) blink.current.visible = Math.sin(clock.elapsedTime * 3) > 0; });
  return (<>
    <Blk x={cx} z={cz - 10.8} w={4.2} h={1} d={1.6} color="#3b3a34" /><Blk x={cx} z={cz - 10.8} w={3.8} h={0.04} d={1.3} color="#5B8DEF" glow="#5B8DEF" y={1} />
    <Blk x={cx + 1.2} z={cz - 10.8} w={0.7} h={0.5} d={0.45} color="#2c3a30" y={1.04} />
    <Blk x={cx + 3} z={cz - 11.6} w={0.12} h={7} d={0.12} color="#6b6b66" /><sprite ref={blink} position={[cx + 3, y + 7.2, cz - 11.6]} scale={[0.7, 0.7, 1]}><spriteMaterial color="#ff2b2b" toneMapped={false} /></sprite>
    <Post x={cx - 6} z={cz + 10.8} text="COMMAND" />
  </>);
}

function SupplyYard() {
  const [cx, cz] = ZONES['in-progress'];
  return (<>
    <Prop id="portable_generator" x={cx - 10.5} z={cz - 3} s={2.2} rot={1.3} /><Prop id="portable_generator" x={cx - 10.5} z={cz} s={2.2} rot={1.8} />
    <Prop id="wooden_military_crate" x={cx + 10.5} z={cz - 2} rot={0.2} /><Prop id="old_military_crate" x={cx + 10.5} z={cz + 1.5} rot={-0.3} /><Prop id="old_military_crate" x={cx + 10.4} z={cz + 1.4} lift={0.7} rot={0.5} />
    <Prop id="metal_jerrycan_green" x={cx + 10} z={cz + 4} s={2} /><Prop id="ammo_box" x={cx + 9.6} z={cz + 5} s={3} />
    {[-5, 5].flatMap((dx) => [-11, -7].map((dz) => <Blk key={`${dx}${dz}`} x={cx + dx} z={cz + dz} w={0.18} h={3.4} d={0.18} color="#3a3328" />))}
    <Blk x={cx} z={cz - 9} w={11} h={0.12} d={4.4} color="#5b6046" y={3.4} />
    <Post x={cx + 6} z={cz + 10.8} text="SUPPLY" />
  </>);
}

function Mast({ alarm }: { alarm: boolean }) {
  const [cx, cz] = ZONES['needs-you'], y = heightAt(cx, cz), lamp = useRef<Sprite>(null), light = useRef<PointLight>(null);
  useFrame(({ clock }) => { const on = alarm ? Math.sin(clock.elapsedTime * 5) > 0 : Math.sin(clock.elapsedTime * 1.2) > 0.9; if (lamp.current) lamp.current.visible = on; if (light.current) light.current.intensity = on ? (alarm ? 90 : 25) : 0; });
  return (<>
    {[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([dx, dz], i) => <Blk key={i} x={cx + dx} z={cz - 11 + dz} w={0.12} h={13} d={0.12} color="#6b6b66" />)}
    {[2, 5, 8, 11].map((h) => <Blk key={h} x={cx} z={cz - 11} w={1.7} h={0.08} d={1.7} color="#6b6b66" y={h} />)}
    <sprite ref={lamp} position={[cx, y + 13.4, cz - 11]} scale={[1.4, 1.4, 1]}><spriteMaterial color="#ff2b2b" toneMapped={false} /></sprite>
    <pointLight ref={light} position={[cx, y + 13, cz - 11]} color="#ff3030" distance={36} decay={1.6} />
    <Post x={cx + 6} z={cz + 10.8} text="ALERT" fg="#ff8a80" />
  </>);
}

function Camp() {
  const [cx, cz] = ZONES.waiting;
  return (<>
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, x = cx + Math.cos(a) * 1, zz = cz + 10.4 + Math.sin(a) * 1; return <mesh key={i} position={[x, heightAt(x, zz) + 0.15, zz]} castShadow><dodecahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color="#4a4640" roughness={1} /></mesh>; })}
    {[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + 0.4, x = cx + Math.cos(a) * 2.6, zz = cz + 10.4 + Math.sin(a) * 2.6; return <mesh key={i} position={[x, heightAt(x, zz) + 0.3, zz]} rotation={[0, -a, Math.PI / 2]} castShadow><cylinderGeometry args={[0.28, 0.28, 1.6, 8]} /><meshStandardMaterial color="#4a3a2c" roughness={1} /></mesh>; })}
    <Prop id="barrel_stove" x={cx + 9.5} z={cz - 4} s={2} /><Prop id="wooden_military_crate" x={cx - 10} z={cz + 1} rot={1.2} /><Prop id="old_military_crate" x={cx - 10.2} z={cz - 1} rot={0.8} />
    <Post x={cx - 6} z={cz + 10.8} text="REST AREA" />
  </>);
}

function LandingZone() {
  const [cx, cz] = ZONES.done, y = heightAt(cx, cz) + 0.08;
  return (<>
    <mesh position={[cx, y, cz]} rotation-x={-Math.PI / 2}><ringGeometry args={[7.6, 8, 40]} /><meshBasicMaterial color="#FFD34E" toneMapped={false} /></mesh>
    {[[-1.4, 0, 0.5, 4], [1.4, 0, 0.5, 4], [0, 0, 3, 0.5]].map(([dx, dz, w, d], i) => <mesh key={i} position={[cx + dx, y + 0.01, cz + dz]} rotation-x={-Math.PI / 2}><planeGeometry args={[w, d]} /><meshBasicMaterial color="#FFD34E" toneMapped={false} /></mesh>)}
    <Blk x={cx + 10.5} z={cz - 4} w={0.15} h={6} d={0.15} color="#6b6b66" /><mesh position={[cx + 11.6, heightAt(cx + 10.5, cz - 4) + 5.6, cz - 4]} rotation-z={-Math.PI / 2}><coneGeometry args={[0.5, 2.4, 10, 1, true]} /><meshStandardMaterial color="#e0602a" side={2} /></mesh>
    <Prop id="street_lamp_01" x={cx - 10} z={cz - 9} s={1.8} /><Prop id="street_lamp_01" x={cx + 10} z={cz + 9} s={1.8} />
    <Post x={cx - 6} z={cz + 10.8} text="LANDING ZONE" fg="#FFD34E" />
  </>);
}

export function Sets({ tickets }: { tickets: Ticket[] }) {
  const alarm = tickets.some((t) => t.state === 'needs-you');
  return <><Headquarters /><SupplyYard /><Mast alarm={alarm} /><Camp /><LandingZone /></>;
}

