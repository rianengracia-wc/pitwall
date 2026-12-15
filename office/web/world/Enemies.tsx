import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { AdditiveBlending, type Group, type Mesh, type MeshStandardMaterial, type Object3D, type Sprite, type SpriteMaterial } from 'three';
import { Gear } from '../scene/Gear.tsx';
import { applyOffsets, offsetsFor } from '../scene/poses.ts';
import type { Enemy } from './enemies.ts';
import { useSoft } from './Fire.tsx';
import { impactSpot } from './blasts.ts';
import { emit } from './events.ts';
import { heightAt } from './terrain.ts';

const SOLDIER = '/models/Soldier.glb', SCALE = 1.6, FALL = 0.8, GONE_AFTER = 2500;
const RIFLEMAN = { kind: 'rifleman', body: 'soldier', gear: ['rifle'] } as const;
const BONES = ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Spine', 'Head'];

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? null : this.props.children; }
}

function Hostile({ e, dyingAt, effects }: { e: Enemy; dyingAt: number | null; effects: boolean }) {
  const gltf = useGLTF(SOLDIER), soft = useSoft();
  const body = useMemo(() => {
    const c = clone(gltf.scene);
    c.traverse((o: Object3D) => { const m = o as Mesh; if (m.isMesh) { m.castShadow = true; const mat = (m.material as MeshStandardMaterial).clone(); mat.color.multiplyScalar(0.38); m.material = mat; } });   // dark uniforms
    return c;
  }, [gltf.scene]);
  const root = useRef<Group>(null), born = useRef(performance.now()), puff = useRef<Sprite>(null), clock = useRef(Math.random() * 6);
  const { actions } = useAnimations(gltf.animations, root);
  const bones = useMemo(() => Object.fromEntries(BONES.map((n) => [n, body.getObjectByName('mixamorig' + n)])), [body]);
  const y = heightAt(e.x, e.z), yaw = Math.atan2(e.aimX - e.x, e.aimZ - e.z);
  useEffect(() => { actions.Idle?.reset().play(); }, [actions]);
  useFrame((_, dt) => {
    const g = root.current; if (!g) return;
    const now = performance.now(), age = (now - born.current) / 1000, fall = dyingAt ? Math.min(1, (now - dyingAt) / 1000 / FALL) : 0;
    clock.current += dt;
    g.scale.setScalar(SCALE * Math.min(1, age / 0.4));                       // appears with a quick grow
    g.rotation.set(-fall * (Math.PI / 2), yaw, 0, 'YXZ'); g.position.set(e.x, y - fall * 0.3, e.z);
    if (!fall) applyOffsets(g, bones, offsetsFor('aim', clock.current));
    if (puff.current) { const k = Math.min(1, age / 1.2); puff.current.visible = effects && k < 1; puff.current.scale.setScalar(2 + k * 5); (puff.current.material as SpriteMaterial).opacity = 0.6 * (1 - k); }
  });
  return (
    <>
      <group ref={root} scale={0.001}>
        <group rotation={[0, Math.PI, 0]}><primitive object={body} /></group>
        <Gear role={{ ...RIFLEMAN, gear: [...RIFLEMAN.gear] }} body="soldier" model={body} figure={root} />
      </group>
      <mesh position={[e.x, y + 0.12, e.z]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.9, 1.15, 24]} /><meshBasicMaterial color="#c0392b" transparent opacity={dyingAt ? 0.15 : 0.55} toneMapped={false} /></mesh>
      <sprite ref={puff} position={[e.x, y + 1, e.z]}><spriteMaterial map={soft} color="#a89270" transparent depthWrite={false} blending={AdditiveBlending} /></sprite>
    </>
  );
}

/** Enemies appear in place with a dust puff and go down in place when they leave the list, then are removed. */
export function Enemies({ enemies, effects }: { enemies: Enemy[]; effects: boolean }) {
  const seen = useRef(new Set<string>()), timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {   // one incoming shell the first time each raider appears; the timer survives a poll that rebuilds the list
    for (const e of enemies) {
      if (seen.current.has(e.id) || timers.current.has(e.id)) continue;
      const [x, z] = impactSpot(e.id, [e.aimX, e.aimZ]);
      timers.current.set(e.id, setTimeout(() => { seen.current.add(e.id); timers.current.delete(e.id); emit({ kind: 'shell', x, z }); }, 900));
    }
  }, [enemies]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [live, setLive] = useState<Map<string, { e: Enemy; dyingAt: number | null }>>(new Map());
  useEffect(() => {
    setLive((prev) => {
      const next = new Map<string, { e: Enemy; dyingAt: number | null }>();
      for (const e of enemies) next.set(e.id, { e, dyingAt: null });
      for (const [id, v] of prev) if (!next.has(id)) next.set(id, { e: v.e, dyingAt: v.dyingAt ?? performance.now() });
      return next;
    });
  }, [enemies]);
  useEffect(() => {
    const id = setInterval(() => setLive((p) => { const n = new Map(p); let hit = false; for (const [k, v] of p) if (v.dyingAt && performance.now() - v.dyingAt > GONE_AFTER) { n.delete(k); hit = true; } return hit ? n : p; }), 500);
    return () => clearInterval(id);
  }, []);
  return <>{[...live.values()].map(({ e, dyingAt }) => <Guard key={e.id}><Suspense fallback={null}><Hostile e={e} dyingAt={dyingAt} effects={effects} /></Suspense></Guard>)}</>;
}
