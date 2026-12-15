import { ANCHOR, ENTRANCE, ROAD_EDGES, ROAD_NODES, ZONES } from '../world/layout.ts';
import type { State } from '../../tickets.ts';

export { ENTRANCE };
type P = [number, number];

/** Dijkstra over the road graph by edge length; returns the node ids from `from` to `to`, or [] if unreachable. */
export function shortestPath(nodes: Record<string, P>, edges: [string, string][], from: string, to: string): string[] {
  const dist: Record<string, number> = { [from]: 0 }, prev: Record<string, string> = {}, todo = new Set(Object.keys(nodes));
  while (todo.size) {
    let u = '', best = Infinity;
    for (const n of todo) if ((dist[n] ?? Infinity) < best) { best = dist[n]; u = n; }
    if (!u) break;
    todo.delete(u);
    if (u === to) break;
    for (const [a, b] of edges) {
      const v = a === u ? b : b === u ? a : null;
      if (!v || !todo.has(v)) continue;
      const d = best + Math.hypot(nodes[u][0] - nodes[v][0], nodes[u][1] - nodes[v][1]);
      if (d < (dist[v] ?? Infinity)) { dist[v] = d; prev[v] = u; }
    }
  }
  if (!(to in dist)) return [];
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return path;
}

const states = Object.keys(ZONES) as State[];
type Start = { node: string; cost: number };
const len = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Where a point joins the road graph: its position's anchor if within 12 of a site, else the two ends of the road it stands on (with the road distance to each). */
function starts([x, z]: P): Start[] {
  let node = '', best = 12;
  for (const s of states) { const d = Math.hypot(x - ZONES[s][0], z - ZONES[s][1]); if (d <= best) { best = d; node = ANCHOR[s]; } }
  if (node) return [{ node, cost: 0 }];
  let edge: [string, string] = ROAD_EDGES[0], near = Infinity, along = 0;
  for (const [a, b] of ROAD_EDGES) {
    const pa = ROAD_NODES[a], pb = ROAD_NODES[b], dx = pb[0] - pa[0], dz = pb[1] - pa[1], t = Math.max(0, Math.min(1, ((x - pa[0]) * dx + (z - pa[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - (pa[0] + t * dx), z - (pa[1] + t * dz));
    if (d < near) { near = d; edge = [a, b]; along = t * Math.hypot(dx, dz); }
  }
  const total = len(ROAD_NODES[edge[0]], ROAD_NODES[edge[1]]);
  return [{ node: edge[0], cost: along }, { node: edge[1], cost: total - along }];
}

/** Waypoints from one point to another, ending at `to`: along the roads, never straight across open ground except inside a site. */
export function route(from: P, to: P): P[] {
  const A = starts(from), B = starts(to);
  if (A.length === 1 && B.length === 1 && A[0].node === B[0].node) return [to];
  let best: string[] = [], bestCost = Infinity;
  for (const a of A) for (const b of B) {
    const path = shortestPath(ROAD_NODES, ROAD_EDGES, a.node, b.node);
    if (!path.length) continue;
    const cost = a.cost + b.cost + path.slice(1).reduce((c, n, i) => c + len(ROAD_NODES[path[i]], ROAD_NODES[n]), 0);
    if (cost < bestCost) { bestCost = cost; best = path; }
  }
  const pts = [...best.map((n) => ROAD_NODES[n]), to];
  return pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
}
