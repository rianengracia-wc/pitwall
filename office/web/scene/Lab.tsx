import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Person } from './Person.tsx';
import { roleFor } from '../roles.ts';
import type { State } from '../../tickets.ts';
import { HQ, heightAt } from '../world/terrain.ts';

const CAST: [State, number][] = [['planned', 0], ['in-progress', 0], ['fixing', 0], ['qa', 0], ['pr-open', 0], ['waiting', 0], ['waiting', 1], ['needs-you', 0], ['done', 0]];

// Dev-only view (?lab): every role side by side on the level HQ plateau, for judging the bodies, gear and poses by eye.
const Y = heightAt(HQ[0], HQ[1]);
export function Lab() {
  return (
    <Canvas camera={{ position: [HQ[0], Y + 3.4, HQ[1] + 13], fov: 38 }} style={{ position: 'fixed', inset: 0 }}>
      <color attach="background" args={['#0F1923']} />
      <hemisphereLight args={['#ffffff', '#223344', 1.6]} /><directionalLight position={[3, 8, 8]} intensity={2} />
      {CAST.map(([state, i], k) => {
        const x = HQ[0] + (k - 4) * 2.3, role = roleFor(state, i);
        return <Person key={k} role={role} tint="#17E0B5" start={[x, HQ[1]]} target={[x, HQ[1]]} ticket={{ id: String(k), project: 'lab', title: role.kind, state, workerAlive: true }} />;
      })}
      <OrbitControls target={[HQ[0], Y + 1.6, HQ[1]]} />
    </Canvas>
  );
}
