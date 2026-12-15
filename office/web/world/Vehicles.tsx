import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Sprite } from 'three';
import type { Ticket } from '../../tickets.ts';
import { Person } from '../scene/Person.tsx';
import { roleFor } from '../roles.ts';
import { ROAD_NODES, ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';
import { heliBodyGeometry, jeepGeometry, rotorGeometry, tankGeometry, turretGeometry } from './shapes.ts';
import { LOOP_LEN, heliAt, loopAt } from './vehicles.ts';
import { Fire } from './Fire.tsx';
import { emit } from './events.ts';
import { tankDistance, tankState } from './tank.ts';
import { Fleet } from './Fleet.tsx';

// Dev aid: ?heli=26 pins the helicopter's clock (26 = landed) so a screenshot can catch it.
const PIN = new URLSearchParams(location.search).get('heli');
const OLIVE = '#3d4430', DRAB = '#4f5a3a', DARK = '#2f3a2a';
const yawOf = (heading: number) => heading - Math.PI / 2;   // the shapes point along +x

function Tank({ turretTurn = 1, at, yaw = 0, patrol = false }: { turretTurn?: number; at?: [number, number]; yaw?: number; patrol?: boolean }) {
  const root = useRef<Group>(null), turret = useRef<Group>(null), flash = useRef<Sprite>(null), hull = useMemo(tankGeometry, []), gun = useMemo(turretGeometry, []);
  const last = useRef<'patrol' | 'hit' | 'burning'>('patrol'), [burning, setBurning] = useState<[number, number] | null>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, g = root.current; if (!g) return;
    let state: 'patrol' | 'hit' | 'burning' = 'patrol';
    if (patrol) {
      state = tankState(t);
      const p = loopAt(tankDistance(t)); g.position.set(p.x, heightAt(p.x, p.z), p.z); g.rotation.y = yawOf(p.heading);
      if (state !== last.current) {   // hit: stops where it is, blows up, burns for 20 s, then drives on
        if (state === 'hit') { emit({ kind: 'tank', x: p.x, z: p.z }); setBurning([p.x, p.z]); }
        if (state === 'patrol') setBurning(null);
        last.current = state;
      }
    } else if (at) { g.position.set(at[0], heightAt(at[0], at[1]), at[1]); g.rotation.y = yaw; }
    if (turret.current && state === 'patrol') turret.current.rotation.y = Math.sin(t * 0.3) * turretTurn;
    if (flash.current) flash.current.visible = state === 'patrol' && t % 8 < 0.15;   // the gun fires every 8 seconds
  });
  return (
    <>
      <group ref={root}>
        <mesh geometry={hull} castShadow receiveShadow><meshStandardMaterial color={OLIVE} roughness={0.8} metalness={0.4} /></mesh>
        <group ref={turret} position={[0, 1.55, 0]}>
          <mesh geometry={gun} castShadow><meshStandardMaterial color={OLIVE} roughness={0.8} metalness={0.4} /></mesh>
          <sprite ref={flash} position={[5, 0.55, 0]} scale={[2.4, 2.4, 1]} visible={false}><spriteMaterial color="#ffd27a" toneMapped={false} /></sprite>
        </group>
      </group>
      {burning && <Fire x={burning[0]} z={burning[1]} y={2.2} size={1.4} light />}
    </>
  );
}

function Jeep() {
  const root = useRef<Group>(null), geo = useMemo(jeepGeometry, []);
  useFrame(({ clock }) => { const g = root.current; if (!g) return; const p = loopAt(LOOP_LEN - clock.elapsedTime * 6); g.position.set(p.x, heightAt(p.x, p.z), p.z); g.rotation.y = yawOf(p.heading + Math.PI); });
  return <group ref={root}><mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={DRAB} roughness={0.85} metalness={0.3} /></mesh></group>;
}

function Helicopter({ visible }: { visible: boolean }) {
  const root = useRef<Group>(null), rotor = useRef<Group>(null), body = useMemo(heliBodyGeometry, []), blades = useMemo(rotorGeometry, []);
  useFrame(({ clock }, dt) => {
    const g = root.current; if (!g) return;
    const h = heliAt(PIN !== null ? Number(PIN) : clock.elapsedTime);
    g.visible = visible && h.phase !== 'away';
    g.position.set(h.x, h.y, h.z); g.rotation.set(h.phase === 'in' ? 0.12 : 0, yawOf(h.heading), 0);
    if (rotor.current && h.rotor) rotor.current.rotation.y += dt * 28;
  });
  return (
    <group ref={root} visible={false}>
      <mesh geometry={body} castShadow><meshStandardMaterial color={DARK} roughness={0.7} metalness={0.5} /></mesh>
      <group ref={rotor} position={[0, 3.1, 0]}><mesh geometry={blades}><meshStandardMaterial color="#1b1b19" /></mesh></group>
    </group>
  );
}

// A few civilians waiting in line on the road before the checkpoint: no tag, not tickets.
function Queue() {
  const [ax, az] = ROAD_NODES.check, [bx, bz] = ROAD_NODES.b1, len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
  return (
    <>
      {[0, 1, 2, 3].map((k) => {
        const t = 0.25 + k * 0.16, side = k % 2 ? 1.3 : -1.3, x = ax + (bx - ax) * t + nx * side, z = az + (bz - az) * t + nz * side;
        return <Person key={k} role={roleFor('waiting', k)} poseOverride="stand" labels={false} tint="#9A8C98" start={[x, z]} target={[x, z]} ticket={{ id: `civ${k}`, project: 'ambient', title: '', state: 'waiting', workerAlive: false }} />;
      })}
    </>
  );
}

/** Ambient extras: none of these is a ticket. Drawn only in high quality. */
export function Vehicles({ tickets, high }: { tickets: Ticket[]; high: boolean }) {
  if (!high) return null;
  const [cx, cz] = ZONES.fixing;
  return <><Tank patrol /><Tank at={[cx + 1, cz - 13]} yaw={0.6} turretTurn={0.5} /><Jeep /><Helicopter visible={tickets.some((t) => t.state === 'done')} /><Queue /><Fleet /></>;
}
