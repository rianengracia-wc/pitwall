import { useMemo } from 'react';
import { BackSide, CanvasTexture } from 'three';

// A smoky dusk dome: dark overhead, a burnt-orange glow at the horizon, so the map has something behind it.
export function Sky() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#15110f'); gr.addColorStop(0.55, '#2e231c'); gr.addColorStop(0.8, '#6a432a'); gr.addColorStop(1, '#3a2c22');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    return new CanvasTexture(c);
  }, []);
  return <mesh scale={[1, 1, 1]}><sphereGeometry args={[700, 24, 16]} /><meshBasicMaterial map={tex} side={BackSide} fog={false} depthWrite={false} /></mesh>;
}
