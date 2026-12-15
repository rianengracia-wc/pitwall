import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { groundFocus } from './blasts.ts';
import { audio } from '../audio.ts';
import { on } from './events.ts';

let lastShot = 0;
const dir = new Vector3();
/** Turns blast and shot events into sound, louder when the camera is near; shots are limited to about ten a second. */
export function Sound() {
  const { camera } = useThree();
  useEffect(() => on((e) => {
    camera.getWorldDirection(dir);
    const [fx, fz] = groundFocus([camera.position.x, camera.position.y, camera.position.z], [dir.x, dir.y, dir.z]), d = Math.hypot(fx - e.x, fz - e.z);   // from where the camera looks, not from its height
    if (e.kind === 'shot') { const t = performance.now(); if (t - lastShot < 100) return; lastShot = t; audio.shot(d); } else audio.blast(d);
  }), [camera]);
  return null;
}
