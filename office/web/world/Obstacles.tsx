import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useTexture } from '@react-three/drei';
import { Color, InstancedMesh, RepeatWrapping, SRGBColorSpace, type BufferGeometry } from 'three';
import { KINDS, OBSTACLES, type Obstacle } from './layout.ts';
import { groundMatrix, spinOf } from './instancing.ts';
import { bunkerGeometry, rockGeometry, ruinGeometry, sandbagGeometry, tentGeometry, treeGeometry, trapGeometry, wireGeometry, wreckGeometry } from './shapes.ts';

type Scale = number | [number, number, number];
function Instances({ items, geometry, scaleOf, lift = 0, colorOf, children }: { items: Obstacle[]; geometry: BufferGeometry; scaleOf: (o: Obstacle) => Scale; lift?: number; colorOf?: (o: Obstacle, i: number) => string; children: ReactNode }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!;
    items.forEach((o, i) => { m.setMatrixAt(i, groundMatrix(o.x, o.z, spinOf(o.x, o.z), scaleOf(o), lift)); if (colorOf) m.setColorAt(i, new Color(colorOf(o, i))); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [items, scaleOf, lift, colorOf]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow receiveShadow>{children}</instancedMesh>;
}

const of = (kind: Obstacle['kind']) => OBSTACLES.filter((o) => o.kind === kind);
const plain = (color: string, rough = 0.95) => <meshStandardMaterial color={color} roughness={rough} />;
const TENT_COLOURS = ['#5b6046', '#6b6a52', '#55604a'];

function BrickRuins({ concrete }: { concrete: boolean }) {
  const tex = useTexture({ map: '/war/tex/broken_brick_wall_diff.jpg', normalMap: '/war/tex/broken_brick_wall_nor.jpg', roughnessMap: '/war/tex/broken_brick_wall_rough.jpg' });
  useLayoutEffect(() => { for (const t of Object.values(tex)) { t.wrapS = t.wrapT = RepeatWrapping; t.needsUpdate = true; } tex.map.colorSpace = SRGBColorSpace; }, [tex]);
  const geo = useMemo(() => ruinGeometry(concrete), [concrete]), items = useMemo(() => (concrete ? [...of('building'), ...of('fort')] : of('ruin')), [concrete]);   // the HQ fort is a big concrete building
  return <Instances items={items} geometry={geo} scaleOf={(o) => o.r / 5} lift={-0.8}><meshStandardMaterial {...tex} color={concrete ? '#8a8680' : '#8a7d72'} /></Instances>;
}

// One drawing per kind; the Record type makes a missing kind a compile error.
const DRAW: Record<Obstacle['kind'], () => ReactNode> = {
  ruin: () => <BrickRuins concrete={false} />,
  building: () => <BrickRuins concrete />,
  tree: () => <Instances items={of('tree')} geometry={useMemo(treeGeometry, [])} scaleOf={(o) => 0.9 + (o.x % 3) * 0.1}>{plain('#4a4038')}</Instances>,
  rock: () => <Instances items={of('rock')} geometry={useMemo(rockGeometry, [])} scaleOf={(o) => [o.r, o.r * 0.7, o.r * 0.9]} lift={0.15} colorOf={(_, i) => (i % 2 ? '#5a5650' : '#6a645c')}>{plain('#ffffff', 1)}</Instances>,
  wire: () => <Instances items={of('wire')} geometry={useMemo(wireGeometry, [])} scaleOf={() => 1}>{plain('#2a2622', 0.6)}</Instances>,
  trap: () => <Instances items={of('trap')} geometry={useMemo(trapGeometry, [])} scaleOf={() => 1}>{plain('#3a3732', 0.7)}</Instances>,
  wreck: () => <Instances items={of('wreck')} geometry={useMemo(wreckGeometry, [])} scaleOf={() => 1} lift={-0.1}>{plain('#262521', 0.85)}</Instances>,
  bunker: () => <Instances items={of('bunker')} geometry={useMemo(bunkerGeometry, [])} scaleOf={(o) => o.r / 3} lift={-0.2}>{plain('#5b5240', 1)}</Instances>,
  sandbag: () => <Instances items={of('sandbag')} geometry={useMemo(sandbagGeometry, [])} scaleOf={() => 1}>{plain('#a89270', 1)}</Instances>,
  tent: () => <Instances items={of('tent')} geometry={useMemo(tentGeometry, [])} scaleOf={() => 1} colorOf={(_, i) => TENT_COLOURS[i % 3]}>{plain('#ffffff', 1)}</Instances>,
  fort: () => null,   // drawn by the concrete BrickRuins above
};

export function Obstacles() {
  return <>{KINDS.map((k) => <group key={k}>{DRAW[k]()}</group>)}</>;
}
