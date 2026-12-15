import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, type Group, type PointLight, type Sprite, type SpriteMaterial } from 'three';
import { heightAt } from './terrain.ts';

let soft: CanvasTexture | null = null;
export function useSoft() {
  return useMemo(() => {
    if (soft) return soft;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return (soft = new CanvasTexture(c));
  }, []);
}

/** Rising smoke: sprites that drift up, grow and fade, each a little behind the last. */
export function Smoke({ at, count = 10, rise = 9, size = 3, color = '#2a2623', speed = 0.08 }: { at: [number, number, number]; count?: number; rise?: number; size?: number; color?: string; speed?: number }) {
  const tex = useSoft(), refs = useRef<(Sprite | null)[]>([]);
  useFrame(({ clock }) => refs.current.forEach((s, i) => {
    if (!s) return;
    const l = (clock.elapsedTime * speed + i / count) % 1;
    s.position.set(Math.sin(i * 4 + l * 3) * 0.6 + l * 3, l * rise, Math.cos(i * 3) * 0.5); s.scale.setScalar(size * (0.5 + l * 2.4));
    (s.material as SpriteMaterial).opacity = Math.sin(Math.PI * l) * 0.5;
  }));
  return <group position={at}>{Array.from({ length: count }, (_, i) => <sprite key={i} ref={(s) => { refs.current[i] = s; }}><spriteMaterial map={tex} color={color} transparent depthWrite={false} /></sprite>)}</group>;
}

/** A flame with a glow, flicker, a rising smoke trail and, optionally, a light that flickers with it. */
export function Fire({ x, z, y = 0.1, size = 1, light = false }: { x: number; z: number; y?: number; size?: number; light?: boolean }) {
  const tex = useSoft(), flames = useRef<Group>(null), lamp = useRef<PointLight>(null), base = heightAt(x, z) + y;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flames.current?.children.forEach((c, i) => c.scale.set(1, 0.8 + Math.sin(t * 9 + i * 2 + x) * 0.25, 1));
    if (lamp.current) lamp.current.intensity = 30 * size * (0.8 + Math.sin(t * 11 + z) * 0.15 + Math.sin(t * 17) * 0.1);
  });
  return (
    <group position={[x, base, z]}>
      <group ref={flames}>
        {[[0.5, 0.25, '#ff7a1a'], [0.35, 0.45, '#ffb347'], [0.18, 0.6, '#fff1b0']].map(([r, h, c], i) => <mesh key={i} position={[0, (h as number) * size * 1.6, 0]} scale={size}><coneGeometry args={[(r as number) * 0.9, (h as number) * 3.4, 8]} /><meshBasicMaterial color={c as string} transparent opacity={0.85} toneMapped={false} /></mesh>)}
      </group>
      <sprite position={[0, 1.2 * size, 0]} scale={[4.5 * size, 4.5 * size, 1]}><spriteMaterial map={tex} color="#ff7a1a" transparent opacity={0.7} depthWrite={false} blending={AdditiveBlending} toneMapped={false} /></sprite>
      {light && <pointLight ref={lamp} color="#ff8a3a" distance={16} decay={1.6} position={[0, 1.4 * size, 0]} />}
      <Smoke at={[0, 2.2 * size, 0]} size={1.2 * size} rise={7 * size} count={7} speed={0.12} />
    </group>
  );
}
