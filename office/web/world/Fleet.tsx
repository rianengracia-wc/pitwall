import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Group, type Sprite, type SpriteMaterial } from 'three';
import { useSoft } from './Fire.tsx';
import { convoyAt, destroyerAt, gunboatAt, jetAt } from './air.ts';
import { ZONES } from './layout.ts';
import { aaGunGeometry, apcGeometry, destroyerGeometry, gunboatGeometry, jetGeometry, radarDishGeometry, truckGeometry } from './shapes.ts';
import { WATER_LEVEL, heightAt } from './terrain.ts';

// Dev aid: ?air=T pins the ships' and jets' clock to T seconds so a screenshot can catch them.
const PIN = new URLSearchParams(location.search).get('air');
const now = (t: number) => (PIN !== null ? Number(PIN) : t);
const yawOf = (heading: number) => heading - Math.PI / 2;   // the shapes point along +x
const HULL = '#4b525a', OLIVE = '#4f5a3a';

function Ship({ at, geometry, scale = 1, wake = 8 }: { at: (t: number) => { x: number; z: number; heading: number }; geometry: () => import('three').BufferGeometry; scale?: number; wake?: number }) {
  const root = useRef<Group>(null), geo = useMemo(geometry, [geometry]), soft = useSoft(), foam = useRef<(Sprite | null)[]>([]);
  useFrame(({ clock }) => {
    const p = at(now(clock.elapsedTime)), g = root.current; if (!g) return;
    g.position.set(p.x, WATER_LEVEL + 0.2 + Math.sin(clock.elapsedTime * 1.3) * 0.08, p.z); g.rotation.set(0, yawOf(p.heading), Math.sin(clock.elapsedTime * 0.9) * 0.02);
    foam.current.forEach((s, i) => { if (s) { s.position.set(-8 * scale - i * 2.2 * scale, -0.1, Math.sin(i * 2) * 0.6); (s.material as SpriteMaterial).opacity = 0.5 * (1 - i / wake); s.scale.setScalar((2 + i * 0.9) * scale); } });
  });
  return (
    <group ref={root}>
      <mesh geometry={geo} scale={scale} castShadow><meshStandardMaterial color={HULL} roughness={0.7} metalness={0.5} /></mesh>
      {Array.from({ length: wake }, (_, i) => <sprite key={i} ref={(s) => { foam.current[i] = s; }}><spriteMaterial map={soft} color="#dfe6ea" transparent depthWrite={false} blending={AdditiveBlending} /></sprite>)}
    </group>
  );
}

function Jet({ k }: { k: 0 | 1 }) {
  const root = useRef<Group>(null), geo = useMemo(jetGeometry, []), soft = useSoft(), trail = useRef<(Sprite | null)[]>([]), burner = useRef<Sprite>(null);
  useFrame(({ clock }) => {
    const j = jetAt(now(clock.elapsedTime), k), g = root.current; if (!g) return;
    g.visible = j.visible; g.position.set(j.x, j.y, j.z); g.rotation.y = yawOf(j.heading);
    if (burner.current) burner.current.scale.setScalar(3.2 + Math.sin(clock.elapsedTime * 40) * 0.5);
    trail.current.forEach((s, i) => { if (s) { s.position.set(-6 - i * 7, 0, 0); s.scale.setScalar(2.4 + i * 1.3); (s.material as SpriteMaterial).opacity = 0.5 * (1 - i / 10); } });
  });
  return (
    <group ref={root} visible={false}>
      <mesh geometry={geo} castShadow><meshStandardMaterial color="#6b7078" roughness={0.5} metalness={0.7} /></mesh>
      <sprite ref={burner} position={[-5.4, 0, 0]}><spriteMaterial map={soft} color="#ff9a45" blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
      {Array.from({ length: 10 }, (_, i) => <sprite key={i} ref={(s) => { trail.current[i] = s; }}><spriteMaterial map={soft} color="#e8e8e8" transparent depthWrite={false} /></sprite>)}
    </group>
  );
}

function Convoy() {
  const refs = useRef<(Group | null)[]>([]), truck = useMemo(truckGeometry, []), apc = useMemo(apcGeometry, []);
  useFrame(({ clock }) => refs.current.forEach((g, k) => { if (!g) return; const c = convoyAt(clock.elapsedTime * 4, k); g.position.set(c.x, heightAt(c.x, c.z), c.z); g.rotation.y = yawOf(c.heading); }));
  return <>{[0, 1, 2, 3].map((k) => <group key={k} ref={(g) => { refs.current[k] = g; }}><mesh geometry={k === 3 ? apc : truck} castShadow receiveShadow><meshStandardMaterial color={OLIVE} roughness={0.85} metalness={0.3} /></mesh></group>)}</>;
}

// Anti-aircraft gun and a turning radar dish at the command post, just outside its set pieces.
function AirDefence() {
  const [cx, cz] = ZONES.planned, dish = useRef<Group>(null), radar = useMemo(radarDishGeometry, []), gun = useMemo(aaGunGeometry, []);
  useFrame((_, dt) => { if (dish.current) dish.current.rotation.y += dt * 1.1; });
  return (
    <>
      <group ref={dish} position={[cx - 13, heightAt(cx - 13, cz - 3), cz - 3]}><mesh geometry={radar} castShadow><meshStandardMaterial color="#8a8f94" roughness={0.6} metalness={0.6} /></mesh></group>
      <mesh geometry={gun} position={[cx + 13, heightAt(cx + 13, cz + 3), cz + 3]} rotation-y={-1.2} castShadow><meshStandardMaterial color={OLIVE} roughness={0.8} metalness={0.4} /></mesh>
    </>
  );
}

/** Ships on the sea and river, jets overhead, a supply convoy on the roads, and air defence at the command post. */
export function Fleet() {
  return <><Ship at={destroyerAt} geometry={destroyerGeometry} wake={10} /><Ship at={gunboatAt} geometry={gunboatGeometry} scale={0.9} wake={6} /><Jet k={0} /><Jet k={1} /><Convoy /><AirDefence /></>;
}
