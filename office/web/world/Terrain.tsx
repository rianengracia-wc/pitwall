import { useLayoutEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import { BufferAttribute, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three';
import { groundAt, MAP, slopeAt, WATER_LEVEL } from './terrain.ts';

export function Terrain({ high }: { high: boolean }) {
  const tex = useTexture({ map: '/war/tex/brown_mud_diff.jpg', normalMap: '/war/tex/brown_mud_nor.jpg', roughnessMap: '/war/tex/brown_mud_rough.jpg' });
  useLayoutEffect(() => { for (const t of Object.values(tex)) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(26, 17); t.needsUpdate = true; } tex.map.colorSpace = SRGBColorSpace; }, [tex]);
  const geo = useMemo(() => {
    const g = new PlaneGeometry(MAP.maxX - MAP.minX, MAP.maxZ - MAP.minZ, high ? 300 : 150, high ? 200 : 100);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = groundAt(x, z), s = slopeAt(x, z);
      pos.setY(i, h);
      const rock = Math.min(1, Math.max(0, (s - 0.35) / 0.4)), wet = h < WATER_LEVEL + 0.6 ? 1 : 0, high_ = Math.min(1, Math.max(0, (h - 9) / 8)), v = 0.92 + ((Math.sin(x * 1.7) * Math.cos(z * 1.3)) * 0.5 + 0.5) * 0.16;
      const r = (0.78 * (1 - rock) + 0.58 * rock) * (1 - 0.6 * wet) + 0.08 * high_, gg = (0.72 * (1 - rock) + 0.56 * rock) * (1 - 0.6 * wet) + 0.06 * high_, b = (0.66 * (1 - rock) + 0.54 * rock) * (1 - 0.55 * wet) + 0.04 * high_;
      col.set([r * v, gg * v, b * v], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [high]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial {...tex} vertexColors /></mesh>;
}
