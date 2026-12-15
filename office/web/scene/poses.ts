import { Quaternion, Vector3, type Object3D } from 'three';
import type { Pose } from './actors.ts';

type Axis = 'x' | 'y' | 'z';
export type Offsets = { rots: [bone: string, axis: Axis, angle: number][]; lift: number };

// Rotations are about the figure's own axes (x = its left, y = up, z = forward), so the bones' local axes never matter.
// Forward raise of a hanging arm is negative about x; an arm out to the figure's left is positive about z, to its right negative.
const SEAT: Offsets['rots'] = [['LeftUpLeg', 'x', -1.5], ['RightUpLeg', 'x', -1.5], ['LeftLeg', 'x', 1.5], ['RightLeg', 'x', 1.5]];

export function offsetsFor(pose: Pose, t: number): Offsets {
  const w = Math.sin(t * 6), fast = Math.sin(t * 16);
  switch (pose) {
    case 'type': return { lift: -0.75, rots: [...SEAT, ['LeftArm', 'x', -0.9], ['RightArm', 'x', -0.9], ['LeftForeArm', 'x', -0.7 + fast * 0.1], ['RightForeArm', 'x', -0.7 - fast * 0.1]] };
    case 'rest': return { lift: -0.75, rots: [...SEAT, ['Head', 'x', 0.25]] };
    case 'hammer': return { lift: 0, rots: [['RightArm', 'x', -1.1 + w * 0.7], ['RightForeArm', 'x', -0.8], ['LeftArm', 'x', -0.6], ['LeftForeArm', 'x', -0.8], ['Spine', 'x', 0.25]] };
    case 'aim': return { lift: 0, rots: [['LeftArm', 'x', -1.45], ['RightArm', 'x', -1.45], ['LeftForeArm', 'x', -0.3], ['RightForeArm', 'x', -0.3]] };
    case 'point': return { lift: 0, rots: [['RightArm', 'x', -1.2 + w * 0.1], ['RightForeArm', 'x', -0.1]] };
    case 'wave': return { lift: 0, rots: [['RightArm', 'z', -2.5 + Math.sin(t * 9) * 0.35]] };
    case 'cheer': return { lift: Math.abs(Math.sin(t * 5)) * 0.35, rots: [['LeftArm', 'z', 2.6], ['RightArm', 'z', -2.6]] };
    default: return { lift: 0, rots: [] };
  }
}

const AX: Record<Axis, Vector3> = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const delta = new Quaternion(), parent = new Quaternion(), rootQ = new Quaternion(), axis = new Vector3();

export function applyOffsets(root: Object3D, bones: Record<string, Object3D | undefined>, o: Offsets) {
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(rootQ);
  for (const [name, a, angle] of o.rots) {
    const b = bones[name];
    if (!b?.parent) continue;
    b.parent.getWorldQuaternion(parent);
    delta.setFromAxisAngle(axis.copy(AX[a]).applyQuaternion(rootQ), angle);
    b.quaternion.premultiply(parent).premultiply(delta).premultiply(parent.invert());   // local' = parent^-1 * delta * parent * local
    b.updateMatrixWorld(true);
  }
}
