import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Euler, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), v = new Vector3(), sc = new Vector3();
function at<G extends BufferGeometry>(g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, kx = 1, ky = 1, kz = 1): G {
  g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), sc.set(kx, ky, kz)));
  return g;
}
const strip = (g: BufferGeometry) => { g.deleteAttribute('uv'); return g; };               // merging needs every part to carry the same attributes
const join = (parts: BufferGeometry[], keepUv = false) => mergeGeometries(keepUv ? parts : parts.map(strip))!;
// a box whose texture repeats with its size, so brick stays brick-sized
function brick(w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const g = new BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.max(w, d)) / 3, (uv.getY(i) * h) / 3);
  return at(g, x, y, z, rx, ry, rz);
}

export const treeGeometry = () => join([at(new CylinderGeometry(0.15, 0.3, 5, 6), 0, 2.5, 0), at(new CylinderGeometry(0.05, 0.12, 2.2, 5), 0.8, 4.2, 0, 0, 0, -0.9), at(new CylinderGeometry(0.04, 0.1, 1.8, 5), -0.6, 3.6, 0.3, 0.4, 0, 0.8), at(new CylinderGeometry(0.04, 0.09, 1.5, 5), 0.1, 4.8, -0.5, -0.6, 0, 0.2)]);
export const rockGeometry = () => new DodecahedronGeometry(1, 0);
export const wireGeometry = () => join(([-1.4, 0, 1.4].map((x) => at(new CylinderGeometry(0.06, 0.06, 1.4, 5), x, 0.7, 0)) as BufferGeometry[]).concat([at(new BoxGeometry(3.2, 0.03, 0.03), 0, 0.5, 0.05), at(new BoxGeometry(3.2, 0.03, 0.03), 0, 1.0, -0.05), at(new TorusGeometry(0.3, 0.02, 4, 10), 0, 0.25, 0, 1.2)]));
export const trapGeometry = () => join([at(new BoxGeometry(2.2, 0.2, 0.2), 0, 0.75, 0, 0, 0, 0.6), at(new BoxGeometry(2.2, 0.2, 0.2), 0, 0.75, 0, 0.6, 0.9, 0), at(new BoxGeometry(2.2, 0.2, 0.2), 0, 0.75, 0, -0.6, 1.8, 0.5)]);
export const sandbagGeometry = () => join(Array.from({ length: 18 }, (_, k) => at(new SphereGeometry(1, 8, 6), ((k % 6) - 2.5 + (Math.floor(k / 6) % 2) * 0.5) * 1.05 * 1.6, 0.35 + Math.floor(k / 6) * 0.6, 0, 0, 0, 0, 0.99, 0.35, 0.58)));
export const tentGeometry = () => join([at(new ConeGeometry(3.2, 2.8, 4), 0, 1.4, 0, 0, Math.PI / 4, 0), at(new BoxGeometry(4.6, 0.1, 4.6), 0, 0.05, 0)]);
export const bunkerGeometry = () => join([at(new SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0, 0, 0, 0, 3, 1.4, 3), at(new BoxGeometry(1.8, 0.35, 0.2), 0, 0.9, 2.55), at(new BoxGeometry(2.4, 0.5, 0.5), 0, 1.5, 2.2)]);
export const wreckGeometry = () => join([at(new BoxGeometry(6, 1.3, 3.4), 0, 0.9, 0), at(new BoxGeometry(6.4, 0.7, 3.8), 0, 0.35, 0), at(new CylinderGeometry(1.35, 1.5, 0.9, 12), -0.2, 1.9, 0), at(new CylinderGeometry(0.16, 0.2, 4.6, 8), 2.8, 2.1, 0.6, 0, 0.2, 1.1)]);
/** Broken walls with a leaning slab and rubble; `concrete` makes it taller and plainer. */
export const ruinGeometry = (concrete = false) => {
  const h = concrete ? 7 : 5;
  return join([brick(8, h, 0.8, 0, h / 2, 0), brick(0.8, h * 0.7, 5.5, -3.6, h * 0.35, 2.7), brick(4.5, h * 0.5, 0.8, 2, h * 0.25, 4.8, 0, 0.2, 0), brick(1.8, 1.4, 0.7, 1.5, h + 0.5, 0, 0, 0, 0.3), brick(1.4, 1.1, 0.7, -2.5, h + 0.3, 0, 0, 0, -0.4),
    at(new CylinderGeometry(0.04, 0.04, 2.6, 5), 0.5, h + 1.2, 0.2, 0.3, 0, 0.5), at(new CylinderGeometry(0.04, 0.04, 2.2, 5), -1.5, h + 1, 0.3, -0.3, 0, -0.6), at(new SphereGeometry(0.6, 5, 4), 2.5, 0.4, 2, 0, 0, 0, 1.3, 0.8, 1), at(new SphereGeometry(0.5, 5, 4), -1, 0.3, 3.4, 0, 0, 0, 1, 0.8, 1.2), at(new SphereGeometry(0.7, 5, 4), 3.5, 0.4, 3.6, 0, 0, 0, 1.2, 0.7, 1)], true);   // indexed rubble: a Dodecahedron is not indexed and cannot merge with the rest
};
