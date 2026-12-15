import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Ticket } from '../../tickets.ts';
import { ZONES } from '../model.ts';
import { Crew } from './Crew.tsx';

export function Scene({ pool, projects, onPick }: { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void }) {
  return (
    <Canvas shadows camera={{ position: [2, 20, 24], fov: 40 }} style={{ position: 'fixed', inset: 0 }}>
      <color attach="background" args={['#0F1923']} />
      <hemisphereLight args={['#c8d8ea', '#33475c', 1.8]} />
      <directionalLight position={[10, 26, 14]} intensity={1.3} castShadow />
      <mesh position={[0, -0.2, 0]} receiveShadow><boxGeometry args={[72, 0.4, 44]} /><meshStandardMaterial color="#18232d" /></mesh>
      {Object.entries(ZONES).map(([state, [x, z]]) => (
        <mesh key={state} position={[x, 0.04, z]}><boxGeometry args={[6.2, 0.08, 6.6]} /><meshStandardMaterial color="#1d2a35" /></mesh>
      ))}
      <Crew pool={pool} projects={projects} onPick={onPick} />
      <OrbitControls target={[1, 0, 0]} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  );
}
