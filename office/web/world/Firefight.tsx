import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Vector3, type Mesh, type PointLight, type Sprite, type SpriteMaterial } from 'three';
import type { Ticket } from '../../tickets.ts';
import { slots, stationFor } from '../model.ts';
import type { Enemy } from './enemies.ts';
import { useSoft } from './Fire.tsx';
import { ARTILLERY, MAX_CRATERS, burstAt } from './fire.ts';
import { emit } from './events.ts';
import { ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';

type V = [number, number, number];
type Source = { id: string; from: V; to: V; every: number; phase: number; dur: number; spread: number };
const POOL = 28, tmp = new Vector3();

function sourcesFor(tickets: Ticket[], enemies: Enemy[]): Source[] {
  const out: Source[] = [], at = slots(tickets), [cx, cz] = ZONES.qa;
  for (const t of tickets) {
    if (t.state !== 'qa' || !t.workerAlive) continue;
    const s = at.get(t.id)!, [x, z] = stationFor(s.state, s.index), k = s.index % 3, tz = cz - 12;
    out.push({ id: `q:${t.id}`, from: [x, heightAt(x, z) + 2.2, z - 1.8], to: [cx + (k - 1) * 4, heightAt(cx, tz) + 1.5, tz], every: 1.4, phase: s.index * 0.37, dur: 0.12, spread: 0 });
  }
  enemies.forEach((e, i) => out.push({ id: `e:${e.id}`, from: [e.x, heightAt(e.x, e.z) + 2.2, e.z], to: [e.aimX, heightAt(e.aimX, e.aimZ) + 1.5, e.aimZ], every: 1.1 + 0.25 * (i % 4), phase: i * 0.2, dur: 0.25, spread: 4 }));
  return out;
}

/** Muzzle flashes and tracers: riflemen at the range fire at the targets, raiders fire at the position they are attacking. */
export function Firefight({ tickets, enemies }: { tickets: Ticket[]; enemies: Enemy[] }) {
  const sources = useMemo(() => sourcesFor(tickets, enemies), [tickets, enemies]), soft = useSoft();
  const shots = useRef<{ from: V; to: V; t0: number; dur: number }[]>([]), next = useRef(new Map<string, number>());
  const bars = useRef<(Mesh | null)[]>([]), flashes = useRef<(Sprite | null)[]>([]), puffs = useRef<(Sprite | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (const s of sources) {
      const due = next.current.get(s.id) ?? t + s.phase;
      if (!next.current.has(s.id)) next.current.set(s.id, due);
      if (t >= due) {
        const j = s.spread ? Math.sin(t * 12.9 + s.phase * 78) * s.spread : 0;
        shots.current.push({ from: s.from, to: [s.to[0] + j, s.to[1], s.to[2] + Math.cos(t * 7.3) * s.spread], t0: t, dur: s.dur });
        emit({ kind: 'shot', x: s.from[0], z: s.from[2] });
        next.current.set(s.id, t + s.every);
      }
    }
    shots.current = shots.current.filter((sh) => t - sh.t0 < sh.dur + 0.3).slice(-POOL);
    for (let i = 0; i < POOL; i++) {
      const sh = shots.current[i], bar = bars.current[i], fl = flashes.current[i], pf = puffs.current[i];
      if (!bar || !fl || !pf) continue;
      if (!sh) { bar.visible = fl.visible = pf.visible = false; continue; }
      const age = t - sh.t0, p = Math.min(1, age / sh.dur);
      bar.visible = age < sh.dur; bar.position.set(sh.from[0] + (sh.to[0] - sh.from[0]) * p, sh.from[1] + (sh.to[1] - sh.from[1]) * p, sh.from[2] + (sh.to[2] - sh.from[2]) * p); bar.lookAt(tmp.set(sh.to[0], sh.to[1], sh.to[2]));
      fl.visible = age < 0.08; fl.position.set(sh.from[0], sh.from[1], sh.from[2]);
      pf.visible = age >= sh.dur && age < sh.dur + 0.3; pf.position.set(sh.to[0], sh.to[1], sh.to[2]); (pf.material as SpriteMaterial).opacity = 0.7 * (1 - (age - sh.dur) / 0.3);
    }
  });
  return (
    <>
      {Array.from({ length: POOL }, (_, i) => (
        <group key={i}>
          <mesh ref={(m) => { bars.current[i] = m; }} visible={false}><boxGeometry args={[0.07, 0.07, 3]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
          <sprite ref={(m) => { flashes.current[i] = m; }} visible={false} scale={[1.6, 1.6, 1]}><spriteMaterial map={soft} color="#ffd27a" blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
          <sprite ref={(m) => { puffs.current[i] = m; }} visible={false} scale={[2.2, 2.2, 1]}><spriteMaterial map={soft} color="#b89a6a" transparent depthWrite={false} /></sprite>
        </group>
      ))}
    </>
  );
}

/** Distant shells: each burst becomes an explosion event at the next artillery spot, and leaves a lasting crater (at most six, oldest recycled). */
export function Artillery() {
  const last = useRef(-1);
  const [craters, setCraters] = useState<number[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, b = burstAt(t), n = Math.floor(t / 7);
    if (b && last.current !== n) { last.current = n; emit({ kind: 'artillery', x: ARTILLERY[b.index].x, z: ARTILLERY[b.index].z }); setCraters((c) => [...c.filter((i) => i !== b.index), b.index].slice(-MAX_CRATERS)); }
  });
  return (
    <>
      {craters.map((i) => { const a = ARTILLERY[i], y = heightAt(a.x, a.z) + 0.1; return (
        <group key={i} position={[a.x, y, a.z]} rotation-x={-Math.PI / 2}>
          <mesh><circleGeometry args={[3.2, 24]} /><meshStandardMaterial color="#1d1712" roughness={1} polygonOffset polygonOffsetFactor={-3} /></mesh>
          <mesh position-z={0.02}><ringGeometry args={[3.2, 4.4, 24]} /><meshStandardMaterial color="#4a3a2c" roughness={1} polygonOffset polygonOffsetFactor={-3} /></mesh>
        </group>); })}
    </>
  );
}
