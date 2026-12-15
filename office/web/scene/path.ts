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
/** The road node a point hangs off: its position's anchor if it is within 12 of one, else the nearest node. */
function hang([x, z]: P): string {
  let node = '', best = 12;
  for (const s of states) { const d = Math.hypot(x - ZONES[s][0], z - ZONES[s][1]); if (d <= best) { best = d; node = ANCHOR[s]; } }
  if (node) return node;
  return Object.keys(ROAD_NODES).reduce((a, b) => (Math.hypot(x - ROAD_NODES[a][0], z - ROAD_NODES[a][1]) <= Math.hypot(x - ROAD_NODES[b][0], z - ROAD_NODES[b][1]) ? a : b));
}

/** Waypoints from one point to another, ending at `to`: to the nearest road node, along the roads, then to `to`. */
export function route(from: P, to: P): P[] {
  const a = hang(from), b = hang(to);
  if (a === b) return [to];
  const pts = [...shortestPath(ROAD_NODES, ROAD_EDGES, a, b).map((n) => ROAD_NODES[n]), to];
  return pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
}
