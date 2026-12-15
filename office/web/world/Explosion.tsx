import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Object3D, type InstancedMesh, type Mesh, type MeshBasicMaterial, type PointLight, type Sprite, type SpriteMaterial } from 'three';
import type { Kind } from './blasts.ts';
import { emit, on } from './events.ts';
import { useSoft } from './Fire.tsx';
import { heightAt } from './terrain.ts';

const SIZE: Partial<Record<Kind, number>> = { shell: 0.6, artillery: 1, victory: 1.6, tank: 1.3 }, LIFE = 10, MAX_LIVE = 4, DEBRIS = 40, dummy = new Object3D();
type Live = { id: number; kind: Kind; x: number; z: number; t0: number };
const rnd = (i: number, k: number) => (Math.sin(i * 127.1 + k * 311.7) + 1) / 2;
const now = () => performance.now() / 1000;

function Blast({ b }: { b: Live }) {
  const soft = useSoft(), size = SIZE[b.kind] ?? 1, y = heightAt(b.x, b.z);
  const fire = useRef<(Sprite | null)[]>([]), ring = useRef<Mesh>(null), debris = useRef<InstancedMesh>(null), smoke = useRef<(Sprite | null)[]>([]), scorch = useRef<MeshBasicMaterial>(null);
  const seeds = useMemo(() => Array.from({ length: DEBRIS }, (_, i) => ({ vx: (rnd(i, 1) - 0.5) * 18 * size, vy: 8 + rnd(i, 2) * 14 * size, vz: (rnd(i, 3) - 0.5) * 18 * size, s: 0.15 + rnd(i, 4) * 0.3 })), [size]);
  useFrame(() => {
    const t = now() - b.t0;
    fire.current.forEach((s, i) => { if (!s) return; const grow = Math.min(1, t / 0.35); s.visible = t < 1.1 + i * 0.3; s.position.set(0, 1 + i * 1.5 * size, 0); s.scale.setScalar(size * (7 + i * 4) * grow); (s.material as SpriteMaterial).opacity = Math.max(0, 1 - t / (1 + i * 0.3)); });
    if (ring.current) { ring.current.visible = t < 0.9; ring.current.scale.setScalar(1 + t * 34 * size); (ring.current.material as MeshBasicMaterial).opacity = 0.55 * Math.max(0, 1 - t / 0.9); }
    if (debris.current) {
      debris.current.visible = t < 3;
      seeds.forEach((d, i) => { const h = Math.max(0, d.vy * t - 4.9 * t * t); dummy.position.set(d.vx * t * 0.6, h, d.vz * t * 0.6); dummy.scale.setScalar(d.s); dummy.rotation.set(t * 5 + i, t * 3, 0); dummy.updateMatrix(); debris.current!.setMatrixAt(i, dummy.matrix); });
      debris.current.instanceMatrix.needsUpdate = true;
    }
    smoke.current.forEach((s, i) => { if (!s) return; const a = t - i * 0.25; s.visible = a > 0 && a < 9; if (a > 0) { s.position.set(Math.sin(i * 2) * 2 + a * 0.9, 2 + a * 1.4, Math.cos(i * 3) * 2); s.scale.setScalar(size * (7 + a * 1.8)); (s.material as SpriteMaterial).opacity = 0.8 * Math.max(0, 1 - a / 9); } });
    if (scorch.current) scorch.current.opacity = 0.8 * (1 - Math.max(0, t - 6) / 4);
  });
  return (
    <group position={[b.x, y, b.z]}>
      {[0, 1, 2].map((i) => <sprite key={i} ref={(s) => { fire.current[i] = s; }}><spriteMaterial map={soft} color={['#fff1b0', '#ffb347', '#ff6a1a'][i]} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>)}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.3}><ringGeometry args={[0.8, 1, 40]} /><meshBasicMaterial color="#ffe0b0" transparent depthWrite={false} toneMapped={false} /></mesh>
      <instancedMesh ref={debris} args={[undefined, undefined, DEBRIS]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#3a3028" roughness={1} /></instancedMesh>
      {Array.from({ length: 8 }, (_, i) => <sprite key={i} ref={(s) => { smoke.current[i] = s; }} visible={false}><spriteMaterial map={soft} color="#5a4f44" transparent depthWrite={false} /></sprite>)}
      <mesh rotation-x={-Math.PI / 2} position-y={0.15}><circleGeometry args={[3.5 * size, 24]} /><meshBasicMaterial ref={scorch} color="#0e0b09" transparent opacity={0.8} depthWrite={false} polygonOffset polygonOffsetFactor={-3} /></mesh>
    </group>
  );
}

/** Explosions for every blast event: fireball, shockwave ring, debris, a lingering smoke plume, a scorch mark and a flash of light. At most 4 at once; high quality only. */
export function Explosions() {
  const [live, setLive] = useState<Live[]>([]), n = useRef(0);
  useEffect(() => on((e) => { if (e.kind === 'shot') return; setLive((l) => [...l, { id: ++n.current, kind: e.kind, x: e.x, z: e.z, t0: now() }].slice(-MAX_LIVE)); }), []);
  useEffect(() => {   // dev aid: ?boom=x,z fires a big blast there every 8 seconds, so a screenshot can catch one
    const q = new URLSearchParams(location.search).get('boom')?.split(',').map(Number);
    if (!q || q.length !== 2 || !q.every(Number.isFinite)) return;
    const id = setInterval(() => emit({ kind: 'victory', x: q[0], z: q[1] }), 8000); emit({ kind: 'victory', x: q[0], z: q[1] });
    return () => clearInterval(id);
  }, []);
  useEffect(() => { const id = setInterval(() => setLive((l) => (l.some((b) => now() - b.t0 > LIFE) ? l.filter((b) => now() - b.t0 <= LIFE) : l)), 1000); return () => clearInterval(id); }, []);
  // Four lights that always exist (a light added or removed makes three.js recompile every lit material), set from the live blasts.
  const lamps = useRef<(PointLight | null)[]>([]);
  useFrame(() => lamps.current.forEach((l, i) => {
    if (!l) return;
    const b = live[i];
    if (!b) { l.intensity = 0; return; }
    const t = now() - b.t0, size = SIZE[b.kind] ?? 1;
    l.position.set(b.x, heightAt(b.x, b.z) + 6, b.z); l.intensity = 1600 * size * Math.max(0, 1 - t / 0.4);
  }));
  return <>{Array.from({ length: MAX_LIVE }, (_, i) => <pointLight key={i} ref={(l) => { lamps.current[i] = l; }} color="#ffb060" distance={160} decay={1.4} intensity={0} />)}{live.map((b) => <Blast key={b.id} b={b} />)}</>;
}
