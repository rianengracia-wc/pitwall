import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, MeshBasicMaterial, PointLight, Sprite } from 'three';
import type { Ticket } from '../../tickets.ts';
import { Sign } from '../scene/kit.tsx';
import { ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';
import { Prop } from './Prop.tsx';
import { sandbagGeometry, wreckGeometry } from './shapes.ts';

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

function Range({ live }: { live: boolean }) {
  const [cx, cz] = ZONES.qa, mats = useRef<MeshBasicMaterial[]>([]), geo = useMemo(sandbagGeometry, []);
  useFrame(({ clock }) => mats.current.forEach((m, i) => m?.color.set(live && Math.sin(clock.elapsedTime * 7 + i * 2) > 0.6 ? '#ffffff' : '#FF4655')));
  return (<>
    {[-4, 0, 4].map((dx, i) => (
      <group key={dx}>
        <Blk x={cx + dx} z={cz - 12} w={1.3} h={2.4} d={0.12} color="#1c1c1a" />
        <mesh position={[cx + dx, heightAt(cx + dx, cz - 12) + 1.5, cz - 11.92]}><circleGeometry args={[0.45, 20]} /><meshBasicMaterial ref={(m) => { if (m) mats.current[i] = m; }} color="#FF4655" toneMapped={false} /></mesh>
      </group>
    ))}
    <mesh geometry={geo} position={[cx, heightAt(cx, cz - 9.8), cz - 9.8]} scale={1.3} castShadow receiveShadow><meshStandardMaterial color="#a89270" roughness={1} /></mesh>
    <Post x={cx - 6} z={cz + 10.8} text="RANGE" fg="#ff8a80" />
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

function RepairDepot() {
  const [cx, cz] = ZONES.fixing, geo = useMemo(wreckGeometry, []);
  return (<>
    <mesh geometry={geo} position={[cx + 10.5, heightAt(cx + 10.5, cz - 1) - 0.1, cz - 1]} rotation-y={0.4} castShadow receiveShadow><meshStandardMaterial color="#262521" roughness={0.85} metalness={0.4} /></mesh>
    <Prop id="Barrel_01" x={cx - 10.5} z={cz - 4} s={2} /><Prop id="Barrel_01" x={cx - 10.5} z={cz - 2.8} s={2} /><Prop id="Barrel_01" x={cx - 9.5} z={cz - 3.4} s={2} />
    <Blk x={cx} z={cz + 10.8} w={5} h={0.9} d={0.8} color="#3b3a34" /><Prop id="metal_jerrycan_green" x={cx - 1} z={cz + 10.8} s={2} lift={0.9} />
    {[0, 1, 2].map((k) => <mesh key={k} position={[cx - 9, heightAt(cx - 9, cz + 9) + 0.25 + k * 0.5, cz + 9]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.55, 0.25, 8, 14]} /><meshStandardMaterial color="#1b1b19" roughness={1} /></mesh>)}
    <Post x={cx + 6} z={cz + 10.8} text="REPAIR" fg="#ffb347" />
  </>);
}

function Checkpoint({ open }: { open: boolean }) {
  const [cx, cz] = ZONES['pr-open'], arm = useRef<Group>(null), z = cz + 9.5;
  useFrame((_, dt) => { if (arm.current) arm.current.rotation.z += ((open ? 1.2 : 0) - arm.current.rotation.z) * Math.min(1, dt * 3); });
  return (<>
    {[-9, -6.5, -4, 4, 6.5, 9].map((dx) => <Prop key={dx} id="concrete_road_barrier" x={cx + dx} z={z} s={1.8} />)}
    <Blk x={cx - 3} z={z} w={0.3} h={1.7} d={0.3} color="#2b2a26" />
    <group ref={arm} position={[cx - 3, heightAt(cx - 3, z) + 1.6, z]}>
      {[0, 1, 2, 3].map((k) => <mesh key={k} position={[1.4 + k * 1.4, 0, 0]} castShadow><boxGeometry args={[1.4, 0.2, 0.2]} /><meshStandardMaterial color={k % 2 ? '#ece8e1' : '#c0392b'} /></mesh>)}
    </group>
    <Blk x={cx + 7.5} z={cz + 6.5} w={2.4} h={2.4} d={2.4} color="#4a4a3a" /><Blk x={cx + 7.5} z={cz + 6.5} w={2.8} h={0.15} d={2.8} color="#2b2a26" y={2.4} />
    <Prop id="street_lamp_01" x={cx - 6} z={cz + 10.5} s={1.6} />
    <Post x={cx + 6} z={cz + 10.8} text="CHECKPOINT" fg="#9fe8d4" />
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
  const has = (s: Ticket['state'], alive = false) => tickets.some((t) => t.state === s && (!alive || t.workerAlive));
  return <><Headquarters /><SupplyYard /><Range live={has('qa', true)} /><Mast alarm={has('needs-you')} /><RepairDepot /><Checkpoint open={has('pr-open')} /><Camp /><LandingZone /></>;
}

