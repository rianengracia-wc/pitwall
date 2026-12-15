import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type MeshBasicMaterial } from 'three';
import type { State } from '../../tickets.ts';
import { STATE_COLOR } from '../colors.ts';
import { ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';

const STATES = Object.keys(ZONES) as State[];

// A coloured ground ring around every place (bright when it has tickets) and a thin light beam over active ones, so activity shows from far away.
export function Rings({ summary }: { summary: Record<State, { count: number; alive: number }> }) {
  const beams = useRef<Partial<Record<State, MeshBasicMaterial | null>>>({});
  useFrame(({ clock }) => { for (const s of STATES) { const m = beams.current[s]; if (m) m.opacity = 0.2 + Math.sin(clock.elapsedTime * 2 + STATES.indexOf(s)) * 0.06; } });
  return (
    <>
      {STATES.map((s) => {
        const [x, z] = ZONES[s], y = heightAt(x, z), active = summary[s].count > 0;
        return (
          <group key={s}>
            <mesh position={[x, y + 0.14, z]} rotation-x={-Math.PI / 2}><ringGeometry args={[9.4, 9.9, 64]} /><meshBasicMaterial color={STATE_COLOR[s]} transparent opacity={active ? 0.9 : 0.25} toneMapped={false} /></mesh>
            {active && <mesh position={[x, y + 30, z]}><cylinderGeometry args={[0.16, 0.16, 60, 8, 1, true]} /><meshBasicMaterial ref={(m) => { beams.current[s] = m; }} color={STATE_COLOR[s]} transparent opacity={0.2} blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>}
          </group>
        );
      })}
    </>
  );
}
