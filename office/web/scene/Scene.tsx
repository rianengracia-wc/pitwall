import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { Ticket } from '../../tickets.ts';
import { ZONES, slots, stationFor, tint } from '../model.ts';

export function Scene({ pool, projects, onPick }: { pool: Ticket[]; projects: string[]; onPick: (t: Ticket) => void }) {
  const at = slots(pool);
  return (
    <Canvas shadows camera={{ position: [2, 20, 24], fov: 40 }} style={{ position: 'fixed', inset: 0 }}>
      <color attach="background" args={['#0F1923']} />
      <hemisphereLight args={['#9fb4c8', '#0b121a', 0.8]} />
      <directionalLight position={[10, 26, 14]} intensity={1.3} castShadow />
      <mesh position={[0, -0.2, 0]} receiveShadow><boxGeometry args={[72, 0.4, 44]} /><meshStandardMaterial color="#18232d" /></mesh>
      {Object.entries(ZONES).map(([state, [x, z]]) => (
        <mesh key={state} position={[x, 0.04, z]}><boxGeometry args={[6.2, 0.08, 6.6]} /><meshStandardMaterial color="#1d2a35" /></mesh>
      ))}
      {pool.map((t) => {
        const s = at.get(t.id)!, [x, z] = stationFor(s.state, s.index);
        return (
          <mesh key={t.id} position={[x, 1, z]} castShadow onClick={() => onPick(t)}>
            <coneGeometry args={[0.5, 2, 8]} /><meshStandardMaterial color={tint(t.project, projects)} />
          </mesh>
        );
      })}
      <OrbitControls target={[1, 0, 0]} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  );
}
