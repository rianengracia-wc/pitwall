import { useLayoutEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import { BufferAttribute, BufferGeometry, RepeatWrapping, SRGBColorSpace } from 'three';
import { ROAD_EDGES, ROAD_NODES } from './layout.ts';
import { BRIDGE, BRIDGE_LEN, DECK_ENDS, groundAt } from './terrain.ts';

const WIDTH = 4, STEP = 2;

export function Roads() {
  const tex = useTexture({ map: '/war/tex/asphalt_04_diff.jpg', normalMap: '/war/tex/asphalt_04_nor.jpg', roughnessMap: '/war/tex/asphalt_04_rough.jpg' });
  useLayoutEffect(() => { for (const t of Object.values(tex)) { t.wrapS = t.wrapT = RepeatWrapping; t.needsUpdate = true; } tex.map.colorSpace = SRGBColorSpace; }, [tex]);
  const geo = useMemo(() => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []; let v0 = 0, run = 0;
    for (const [a, b] of ROAD_EDGES) {
      if ((a === 'b1' && b === 'b2')) continue;                    // the bridge draws its own deck
      const [ax, az] = ROAD_NODES[a], [bx, bz] = ROAD_NODES[b], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / STEP)), nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        for (const side of [-1, 1]) { const px = x + nx * WIDTH / 2 * side, pz = z + nz * WIDTH / 2 * side; pos.push(px, groundAt(px, pz) + 0.07, pz); uv.push(side < 0 ? 0 : 1, (run + t * len) / 6); }
      }
      for (let i = 0; i < n; i++) { const k = v0 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      v0 += (n + 1) * 2; run += len;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial {...tex} color="#8a857e" polygonOffset polygonOffsetFactor={-2} /></mesh>;
}

export function Bridge() {
  const [ax, az] = BRIDGE.from, [bx, bz] = BRIDGE.to, mx = (ax + bx) / 2, mz = (az + bz) / 2, yaw = Math.atan2(bx - ax, bz - az) , rise = DECK_ENDS[1] - DECK_ENDS[0], pitch = -Math.atan2(rise, BRIDGE_LEN), len = Math.hypot(BRIDGE_LEN, rise) + 5;
  const m = <meshStandardMaterial color="#4a443d" roughness={0.9} />;
  return (
    <group position={[mx, (DECK_ENDS[0] + DECK_ENDS[1]) / 2, mz]} rotation={[0, yaw, 0]}>
      <group rotation={[pitch, 0, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow receiveShadow><boxGeometry args={[5.2, 0.4, len]} />{m}</mesh>
        {[-2.5, 2.5].map((x) => <mesh key={x} position={[x, 0.55, 0]} castShadow><boxGeometry args={[0.15, 0.7, len]} /><meshStandardMaterial color="#6a5a4a" roughness={0.8} /></mesh>)}
      </group>
      {[-8, -3, 3, 8].flatMap((z) => [-2, 2].map((x) => <mesh key={`${x}${z}`} position={[x, -2.2, z]} castShadow><cylinderGeometry args={[0.35, 0.35, 4.4, 8]} />{m}</mesh>))}
    </group>
  );
}
