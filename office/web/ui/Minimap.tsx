import { useEffect, useMemo, useRef } from 'react';
import type { Ticket } from '../../tickets.ts';
import { ROAD_EDGES, ROAD_NODES, ZONES } from '../world/layout.ts';
import { groundAt, isWater, MAP, nearestDry } from '../world/terrain.ts';
import { slots, stationFor, tint } from '../model.ts';
import { STATE_COLOR } from '../colors.ts';

const W = 240, H = 160, sx = (x: number) => ((x - MAP.minX) / (MAP.maxX - MAP.minX)) * W, sz = (z: number) => ((z - MAP.minZ) / (MAP.maxZ - MAP.minZ)) * H;

function useBase() {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d')!, img = g.createImageData(W, H);
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const x = MAP.minX + ((px + 0.5) / W) * (MAP.maxX - MAP.minX), z = MAP.minZ + ((py + 0.5) / H) * (MAP.maxZ - MAP.minZ), i = (py * W + px) * 4;
      const water = isWater(x, z), shade = Math.max(0.35, Math.min(1.3, 0.8 + (groundAt(x - 1.5, z) - groundAt(x + 1.5, z)) * 0.12 + (groundAt(x, z - 1.5) - groundAt(x, z + 1.5)) * 0.06));
      img.data.set(water ? [44, 74, 77, 255] : [Math.min(255, 120 * shade), Math.min(255, 104 * shade), Math.min(255, 84 * shade), 255], i);
    }
    g.putImageData(img, 0, 0);
    return c;
  }, []);
}

export function Minimap({ pool, projects, onGo }: { pool: Ticket[]; projects: string[]; onGo: (x: number, z: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), base = useBase();
  useEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.drawImage(base, 0, 0);
    g.strokeStyle = 'rgba(30,26,22,.9)'; g.lineWidth = 1.5;
    for (const [a, b] of ROAD_EDGES) { g.beginPath(); g.moveTo(sx(ROAD_NODES[a][0]), sz(ROAD_NODES[a][1])); g.lineTo(sx(ROAD_NODES[b][0]), sz(ROAD_NODES[b][1])); g.stroke(); }
    for (const [state, [x, z]] of Object.entries(ZONES)) { g.fillStyle = STATE_COLOR[state as keyof typeof STATE_COLOR]; g.fillRect(sx(x) - 4, sz(z) - 4, 8, 8); g.strokeStyle = '#0F1923'; g.lineWidth = 1; g.strokeRect(sx(x) - 4, sz(z) - 4, 8, 8); }
    const at = slots(pool);
    for (const t of pool) { const s = at.get(t.id)!, [x, z] = stationFor(s.state, s.index); g.fillStyle = tint(t.project, projects); g.beginPath(); g.arc(sx(x), sz(z), 2.6, 0, 7); g.fill(); }
  }, [pool, projects, base]);
  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), [x, z] = nearestDry(MAP.minX + ((e.clientX - r.left) / r.width) * (MAP.maxX - MAP.minX), MAP.minZ + ((e.clientY - r.top) / r.height) * (MAP.maxZ - MAP.minZ));
    onGo(x, z);
  };
  return <canvas ref={ref} className="minimap" width={W} height={H} onClick={click} />;
}
