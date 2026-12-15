import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { audio } from '../audio.ts';
import { on } from './events.ts';

let lastShot = 0;
/** Turns blast and shot events into sound, louder when the camera is near; shots are limited to about ten a second. */
export function Sound() {
  const { camera } = useThree();
  useEffect(() => on((e) => {
    const d = Math.hypot(camera.position.x - e.x, camera.position.y, camera.position.z - e.z);
    if (e.kind === 'shot') { const t = performance.now(); if (t - lastShot < 100) return; lastShot = t; audio.shot(d); } else audio.blast(d);
  }), [camera]);
  return null;
}
