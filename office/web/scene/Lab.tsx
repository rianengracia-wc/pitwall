import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Person } from './Person.tsx';
import type { Pose } from './actors.ts';

const POSES: Pose[] = ['stand', 'type', 'rest', 'hammer', 'aim', 'point', 'wave', 'cheer'];

// Dev-only view (?lab): every pose side by side, for judging the bone offsets by eye.
export function Lab() {
  return (
    <Canvas camera={{ position: [0, 3.2, 11], fov: 38 }} style={{ position: 'fixed', inset: 0 }}>
      <color attach="background" args={['#0F1923']} />
      <hemisphereLight args={['#ffffff', '#223344', 1.6]} /><directionalLight position={[3, 8, 8]} intensity={2} />
      {POSES.map((p, i) => {
        const x = (i - 3.5) * 2.1;
        return <Person key={p} poseOverride={p} tint="#17E0B5" start={[x, 0]} target={[x, 0]} ticket={{ id: p, project: 'lab', title: p, state: 'building', workerAlive: true }} />;
      })}
      <OrbitControls target={[0, 1.5, 0]} />
    </Canvas>
  );
}
