export type Wall = { x: number; z: number; w: number; d: number };
export const ENTRANCE: [number, number] = [-24, 3];
export const HALL_Z = 0.5, THICK = 0.4;

const along = (z: number, x0: number, x1: number): Wall => ({ x: (x0 + x1) / 2, z, w: x1 - x0, d: THICK });
const down = (x: number, z0: number, z1: number): Wall => ({ x, z: (z0 + z1) / 2, w: THICK, d: z1 - z0 });

// A hallway at z 0.5 runs east to west; rooms open onto it through 2.4-wide doorways. Row A is at z < 0, row B at z > 0.
export const WALLS: Wall[] = [
  ...[[-18, -15.2], [-12.8, -8.2], [-5.8, -0.2], [2.2, 7.8], [10.2, 12.5]].map(([a, b]) => along(-0.7, a, b)),
  ...[[-18, -8.2], [-5.8, -0.2], [2.2, 7.8], [10.2, 12.5]].map(([a, b]) => along(1.7, a, b)),
  ...[-10.5, -3, 5].flatMap((x) => [down(x, -8.5, -0.7), down(x, 1.7, 8.5)]),
  along(-8.5, -18, 12.5), along(8.5, -18, 12.5),
  down(-18, -8.5, -0.7), down(-18, 1.7, 8.5), down(12.5, -8.5, -0.7), down(12.5, 1.7, 8.5),
];

type Place = { key: string; up: [number, number][] };
const ROOMS = [[-18, -10.5, -14], [-10.5, -3, -7], [-3, 5, 1], [5, 12.5, 9]] as const;

function where([x, z]: [number, number]): Place {
  if (x < -18) return { key: 'west', up: [[-19.5, HALL_Z], [-17.2, HALL_Z]] };
  if (x > 12.5) return { key: 'east', up: [[13.4, HALL_Z], [11.8, HALL_Z]] };
  if (z > -0.5 && z < 1.5) return { key: 'hall', up: [[x, HALL_Z]] };
  const [, , cx] = ROOMS.find(([a, b]) => x >= a && x < b) ?? ROOMS[3], north = z < 0;
  return { key: `${north ? 'A' : 'B'}${cx}`, up: [[cx, north ? -1.6 : 2.8], [cx, HALL_Z]] };
}

export function route(from: [number, number], to: [number, number]): [number, number][] {
  const a = where(from), b = where(to);
  if (a.key === b.key) return [to];
  const pts = [...a.up, ...[...b.up].reverse(), to];
  return pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
}
