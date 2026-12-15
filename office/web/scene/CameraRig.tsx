import { useEffect, useRef, type ElementRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { groundFocus, shakeAmount } from '../world/blasts.ts';
import { on } from '../world/events.ts';
import { groundAt, MAP } from '../world/terrain.ts';

export type Goal = { pos: Vector3; target: Vector3 };
export const HOME: Goal = { pos: new Vector3(0, 150, 170), target: new Vector3(0, 0, 0) };
export const goalAt = (x: number, z: number): Goal => { const h = groundAt(x, z); return { pos: new Vector3(x, h + 16, z + 26), target: new Vector3(x, h + 1.5, z) }; };

const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']);
const fwd = new Vector3(), right = new Vector3(), move = new Vector3(), shake = new Vector3(), look = new Vector3(), SHAKE_UNITS = 1.4;

// Eases the camera toward a goal until the user drags or pans, adds WASD and arrow panning, and keeps the camera off the ground.
export function CameraRig({ ctl, goal, live, shakes = true }: { ctl: RefObject<ElementRef<typeof OrbitControls> | null>; goal: Goal | null; live: RefObject<boolean>; shakes?: boolean }) {
  const held = useRef(new Set<string>()), blasts = useRef<{ x: number; z: number; t0: number }[]>([]);
  useEffect(() => on((e) => { if (e.kind !== 'shot') blasts.current = [...blasts.current.filter((b) => performance.now() - b.t0 < 800), { x: e.x, z: e.z, t0: performance.now() }]; }), []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (KEYS.has(k) && !e.metaKey && !e.ctrlKey) { held.current.add(k); live.current = false; } };
    const up = (e: KeyboardEvent) => held.current.delete(e.key.toLowerCase());
    const drop = () => held.current.clear();                       // a keyup lost to alt-tab must not leave the camera panning
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', drop);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', drop); };
  }, [live]);
  useFrame(({ camera }, dt) => {
    const c = ctl.current;
    if (!c) return;
    if (goal && live.current) { camera.position.lerp(goal.pos, 0.06); c.target.lerp(goal.target, 0.06); }
    if (held.current.size) {
      fwd.subVectors(c.target, camera.position).setY(0).normalize(); right.set(-fwd.z, 0, fwd.x);
      move.set(0, 0, 0);
      for (const k of held.current) { if (k === 'w' || k === 'arrowup') move.add(fwd); if (k === 's' || k === 'arrowdown') move.sub(fwd); if (k === 'd' || k === 'arrowright') move.add(right); if (k === 'a' || k === 'arrowleft') move.sub(right); }
      move.multiplyScalar(Math.max(18, camera.position.distanceTo(c.target) * 0.7) * dt);
      camera.position.add(move); c.target.add(move);
    }
    c.target.x = Math.max(MAP.minX, Math.min(MAP.maxX, c.target.x)); c.target.z = Math.max(MAP.minZ, Math.min(MAP.maxZ, c.target.z));
    camera.position.y = Math.max(camera.position.y, groundAt(camera.position.x, camera.position.z) + 1.5);
    camera.position.sub(shake);                      // take last frame's shake off before orbiting
    c.update();
    let amt = 0; const t = performance.now();
    if (shakes) { camera.getWorldDirection(look); const [fx, fz] = groundFocus([camera.position.x, camera.position.y, camera.position.z], [look.x, look.y, look.z]); for (const b of blasts.current) amt = Math.max(amt, shakeAmount(Math.hypot(fx - b.x, fz - b.z), (t - b.t0) / 1000)); }   // measured from where the camera looks; none in low quality
    shake.set((Math.random() - 0.5) * amt * SHAKE_UNITS, (Math.random() - 0.5) * amt * SHAKE_UNITS, (Math.random() - 0.5) * amt * SHAKE_UNITS);
    camera.position.add(shake);
  });
  return null;
}
