import type { ElementRef, RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';

export type Goal = { pos: Vector3; target: Vector3 };
export const HOME: Goal = { pos: new Vector3(-2, 22, 26), target: new Vector3(-2, 0, 0) };
export const goalAt = (x: number, z: number): Goal => ({ pos: new Vector3(x, 9, z + 12), target: new Vector3(x, 1.2, z) });

// Eases the camera toward a goal until the user drags (`live` is cleared by the controls' onStart).
export function CameraRig({ ctl, goal, live }: { ctl: RefObject<ElementRef<typeof OrbitControls> | null>; goal: Goal | null; live: RefObject<boolean> }) {
  useFrame(({ camera }) => {
    const c = ctl.current;
    if (!c || !goal || !live.current) return;
    camera.position.lerp(goal.pos, 0.06); c.target.lerp(goal.target, 0.06); c.update();
  });
  return null;
}
