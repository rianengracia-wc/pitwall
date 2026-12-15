import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Ticket } from '../../tickets.ts';
import { Crew } from './Crew.tsx';
import { Environment } from './Environment.tsx';
import { Sets } from './Sets.tsx';

export function Scene({ pool, projects, onPick }: { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void }) {
  return (
    <Canvas shadows camera={{ position: [-2, 22, 26], fov: 40 }} style={{ position: 'fixed', inset: 0 }}>
      <Environment />
      <Sets tickets={pool} />
      <Crew pool={pool} projects={projects} onPick={onPick} />
      <OrbitControls target={[-2, 0, 0]} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  );
}
