import { useEffect, useMemo } from 'react';
import { CanvasTexture } from 'three';

type V3 = [number, number, number];

export function Box({ at, size, color = '#ECE8E1', glow, rot = 0 }: { at: V3; size: V3; color?: string; glow?: string; rot?: number }) {
  return (
    <mesh position={at} rotation={[0, rot, 0]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.8} metalness={0.15} emissive={glow ?? '#000000'} emissiveIntensity={glow ? 1.15 : 0} toneMapped={!glow} />
    </mesh>
  );
}

export function useText(text: string, fg = '#ECE8E1', bg = 'rgba(15,25,35,0.92)') {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
    g.fillStyle = fg; g.font = '700 64px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle'; g.fillText(text.toUpperCase().slice(0, 18), 24, 84);
    return new CanvasTexture(c);
  }, [text, fg, bg]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

export function Sign({ at, text, w = 3.4, rot = 0, fg = '#17E0B5' }: { at: V3; text: string; w?: number; rot?: number; fg?: string }) {
  const tex = useText(text, fg);
  return <mesh position={at} rotation={[0, rot, 0]}><planeGeometry args={[w, w * 0.3125]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
