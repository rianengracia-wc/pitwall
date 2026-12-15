import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Vector3 } from 'three';
import type { State } from '../../tickets.ts';
import { STATE_COLOR } from '../colors.ts';
import { PLACES, labelFade } from '../legend.ts';
import { ZONES } from './layout.ts';
import { heightAt } from './terrain.ts';

const STATES = Object.keys(ZONES) as State[], v = new Vector3();

// One readable label over every place: its name, a plain word, and how many tickets are there. Faded by camera distance.
export function ZoneLabels({ summary, onGo, visible }: { summary: Record<State, { count: number; alive: number }>; onGo: (x: number, z: number) => void; visible: boolean }) {
  const els = useRef<Partial<Record<State, HTMLDivElement | null>>>({});
  useFrame(({ camera }) => {
    for (const s of STATES) {
      const e = els.current[s]; if (!e) continue;
      const [x, z] = ZONES[s], op = visible ? labelFade(camera.position.distanceTo(v.set(x, heightAt(x, z) + 9, z)), 'zone') * (summary[s].count ? 1 : 0.55) : 0;
      e.style.opacity = String(op); e.style.pointerEvents = op > 0.2 ? 'auto' : 'none'; e.style.display = op < 0.02 ? 'none' : 'flex';
    }
  });
  return (
    <>
      {STATES.map((s) => {
        const [x, z] = ZONES[s];
        return (
          <Html key={s} position={[x, heightAt(x, z) + 9, z]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <div ref={(e) => { els.current[s] = e; }} className="zone" style={{ borderLeftColor: STATE_COLOR[s] }} onClick={() => onGo(x, z)}>
              <b>{PLACES[s].name}</b><span>{PLACES[s].plain}</span><i style={{ background: STATE_COLOR[s] }}>{summary[s].count}</i>
            </div>
          </Html>
        );
      })}
    </>
  );
}
