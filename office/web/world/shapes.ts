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

export const tankGeometry = () => join([at(new BoxGeometry(6, 1.1, 3.2), 0, 1.0, 0), at(new BoxGeometry(2, 0.8, 3.2), 3.2, 0.8, 0, 0, 0, -0.45), at(new BoxGeometry(6.6, 0.9, 0.8), 0, 0.45, 1.7), at(new BoxGeometry(6.6, 0.9, 0.8), 0, 0.45, -1.7),
  ...[-2.4, -1.2, 0, 1.2, 2.4].flatMap((x) => [1.7, -1.7].map((z) => at(new CylinderGeometry(0.42, 0.42, 0.9, 10), x, 0.45, z, Math.PI / 2)))]);
/** The turret and gun, origin at the turret's pivot so it can turn on the hull. */
export const turretGeometry = () => join([at(new BoxGeometry(2.6, 0.9, 2.4), 0, 0.45, 0), at(new CylinderGeometry(0.13, 0.16, 3.8, 8), 2.9, 0.55, 0, 0, 0, Math.PI / 2), at(new BoxGeometry(0.5, 0.4, 0.5), 1.4, 0.55, 0)]);
export const jeepGeometry = () => join([at(new BoxGeometry(3.4, 0.8, 1.7), 0, 0.85, 0), at(new BoxGeometry(1.2, 0.5, 1.6), 1.3, 1.4, 0), at(new BoxGeometry(0.1, 0.7, 1.5), 0.6, 1.6, 0, 0, 0, -0.3),
  ...[1.1, -1.1].flatMap((x) => [0.9, -0.9].map((z) => at(new CylinderGeometry(0.42, 0.42, 0.35, 10), x, 0.42, z, Math.PI / 2)))]);
export const heliBodyGeometry = () => join([at(new BoxGeometry(4.6, 1.4, 1.5), 0, 1.6, 0), at(new SphereGeometry(0.75, 10, 8), 2.3, 1.6, 0, 0, 0, 0, 1, 0.95, 1), at(new BoxGeometry(4.4, 0.35, 0.35), -4.4, 1.9, 0), at(new BoxGeometry(0.2, 1.3, 0.6), -6.5, 2.3, 0, 0, 0, 0.3),
  at(new CylinderGeometry(0.12, 0.12, 0.8, 6), 0, 2.6, 0), at(new BoxGeometry(4, 0.1, 0.1), 0, 0.5, 0.8), at(new BoxGeometry(4, 0.1, 0.1), 0, 0.5, -0.8), at(new BoxGeometry(0.1, 1, 0.1), 1, 1, 0.8), at(new BoxGeometry(0.1, 1, 0.1), -1, 1, -0.8)]);
/** Two crossed blades, origin at the hub, to be spun about y. */
export const rotorGeometry = () => join([at(new BoxGeometry(9, 0.05, 0.35), 0, 0, 0), at(new BoxGeometry(0.35, 0.05, 9), 0, 0, 0)]);

// Bow along +x, like the other vehicles; origins on the waterline or the ground.
export const destroyerGeometry = () => join([at(new BoxGeometry(20, 2.2, 4.6), 0, 1.1, 0), at(new BoxGeometry(5, 2.2, 3), 12, 1.1, 0, 0, Math.PI / 4, 0), at(new BoxGeometry(7, 2.2, 3.6), 0, 3.3, 0), at(new BoxGeometry(3, 2, 2.8), -1, 5.3, 0),
  at(new CylinderGeometry(0.7, 0.7, 2.4, 10), -4, 5.2, 0), at(new CylinderGeometry(0.06, 0.06, 6, 5), 1.5, 8.5, 0),
  ...[7, -8].flatMap((x) => [at(new CylinderGeometry(1.1, 1.3, 1, 10), x, 2.7, 0), at(new CylinderGeometry(0.14, 0.14, 4.4, 8), x + 2.6, 2.9, 0, 0, 0, Math.PI / 2)])]);
export const gunboatGeometry = () => join([at(new BoxGeometry(9, 1.2, 2.6), 0, 0.6, 0), at(new BoxGeometry(2.6, 1.2, 2), 5.6, 0.6, 0, 0, Math.PI / 4, 0), at(new BoxGeometry(3, 1.6, 2), -0.5, 2, 0), at(new CylinderGeometry(0.1, 0.1, 2.6, 6), 3, 1.9, 0, 0, 0, Math.PI / 2), at(new CylinderGeometry(0.05, 0.05, 3, 5), -0.5, 4, 0)]);
export const jetGeometry = () => join([at(new CylinderGeometry(0.55, 0.3, 9, 10), 0, 0, 0, 0, 0, Math.PI / 2), at(new ConeGeometry(0.55, 2.4, 10), 5.6, 0, 0, 0, 0, -Math.PI / 2), at(new BoxGeometry(3.4, 0.12, 5.6), -0.8, 0, 0, 0, 0, 0), at(new BoxGeometry(1.6, 1.1, 0.12), -4, 0.8, 0.6, 0, 0, 0.1), at(new BoxGeometry(1.6, 1.1, 0.12), -4, 0.8, -0.6, 0, 0, 0.1), at(new BoxGeometry(1.8, 0.1, 2.6), -4, 0, 0)]);
export const truckGeometry = () => join([at(new BoxGeometry(1.8, 1.7, 2.2), 2.2, 1.6, 0), at(new BoxGeometry(4.2, 0.4, 2.2), -0.6, 0.8, 0), at(new BoxGeometry(4.2, 2.2, 2.3), -0.6, 2.1, 0),
  ...[2.4, -1.4].flatMap((x) => [1.15, -1.15].map((z) => at(new CylinderGeometry(0.5, 0.5, 0.4, 10), x, 0.5, z, Math.PI / 2)))]);
export const apcGeometry = () => join([at(new BoxGeometry(5.4, 1.5, 2.6), 0, 1.3, 0), at(new BoxGeometry(2, 0.8, 2.6), 3.2, 1, 0, 0, 0, -0.45), at(new CylinderGeometry(0.7, 0.8, 0.5, 10), 0, 2.3, 0), at(new CylinderGeometry(0.07, 0.07, 2, 6), 1.4, 2.4, 0, 0, 0, Math.PI / 2),
  ...[2, 0.6, -0.8, -2].flatMap((x) => [1.35, -1.35].map((z) => at(new CylinderGeometry(0.5, 0.5, 0.4, 10), x, 0.5, z, Math.PI / 2)))]);
/** A dish on a post, origin at the foot; the dish faces +x and is meant to be turned about y. */
export const radarDishGeometry = () => join([at(new CylinderGeometry(0.2, 0.3, 3.6, 8), 0, 1.8, 0), at(new SphereGeometry(1.8, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.2, 3.9, 0, 0, 0, -Math.PI / 2, 1, 1, 1.4), at(new CylinderGeometry(0.05, 0.05, 1.4, 5), 1.2, 3.9, 0, 0, 0, Math.PI / 2)]);
export const aaGunGeometry = () => join([at(new CylinderGeometry(1.2, 1.4, 0.8, 10), 0, 0.4, 0), at(new BoxGeometry(1.6, 1.2, 1.6), 0, 1.4, 0), ...[0.35, -0.35].map((z) => at(new CylinderGeometry(0.09, 0.09, 3.2, 6), 1.5, 2.2, z, 0, 0, Math.PI / 2 - 0.75))]);
