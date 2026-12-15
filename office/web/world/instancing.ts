import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { heightAt } from './terrain.ts';

const q = new Quaternion(), e = new Euler(), p = new Vector3(), s = new Vector3();

/** A matrix that stands an instance on the terrain at (x, z), turned by rotY, lifted by `lift`. */
export function groundMatrix(x: number, z: number, rotY: number, scale: number | [number, number, number], lift = 0): Matrix4 {
  const k = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return new Matrix4().compose(p.set(x, heightAt(x, z) + lift, z), q.setFromEuler(e.set(0, rotY, 0)), s.set(k[0], k[1], k[2]));
}

/** A fixed pseudo-random turn for an object at (x, z), so it looks the same on every load. */
export const spinOf = (x: number, z: number) => ((((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) + 1) % 1) * Math.PI * 2;
