import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, normalize, sep, extname } from 'node:path';
import { promisify } from 'node:util';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { toTickets, type Ticket } from './tickets.ts';

const exec = promisify(execFile);
const gh = async (url: string) => (await exec('gh', ['pr', 'view', url, '--json', 'statusCheckRollup'], { timeout: 10_000 })).stdout;

type Check = { conclusion?: string; state?: string; status?: string };
const BAD = ['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'STARTUP_FAILURE'], GOOD = ['SUCCESS', 'NEUTRAL', 'SKIPPED'];
const cache = new Map<string, { at: number; ci?: 'pass' | 'fail' }>();

// A label only: pending, empty or any gh failure gives no mark. Cached 60 s per PR.
export async function ciMark(url: string, run: (url: string) => Promise<string> = gh, now = Date.now()): Promise<'pass' | 'fail' | undefined> {
  const hit = cache.get(url);
  if (hit && now - hit.at < 60_000) return hit.ci;
  let ci: 'pass' | 'fail' | undefined;
  try {
    const checks: Check[] = JSON.parse(await run(url)).statusCheckRollup ?? [];
    const r = checks.map((c) => c.conclusion || c.state || c.status || '');
    ci = r.some((x) => BAD.includes(x)) ? 'fail' : r.length && r.every((x) => GOOD.includes(x)) ? 'pass' : undefined;
  } catch { ci = undefined; }
  cache.set(url, { at: now, ci });
  return ci;
}

const orca = async (args: string[]) => (await exec('orca', args, { maxBuffer: 16 * 1024 * 1024, timeout: 10_000 })).stdout;

async function ask(run: (args: string[]) => Promise<string>, args: string[]) {
  const out = JSON.parse(await run(args));
  if (!out.ok) throw new Error(out.error?.message ?? 'orca failed');
  return out.result;
}

export function collect(run: (args: string[]) => Promise<string>, timeoutMs = 15_000): Promise<Ticket[]> {
  let timer: NodeJS.Timeout;
  const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('orca timed out')), timeoutMs); });
  return Promise.race([gather(run), late]).finally(() => clearTimeout(timer));
}

async function gather(run: (args: string[]) => Promise<string>): Promise<Ticket[]> {
  const { bots } = await ask(run, ['bot', 'list', '--json']);
  const items: unknown[] = [];
  for (const b of bots) items.push(...(await ask(run, ['bot', 'item', 'list', '--bot', b.name, '--all', '--json'])).items);
  const { workers } = await ask(run, ['orchestration', 'worker-list', '--json']);
  return toTickets(items, workers);
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

export async function staticFile(dist: string, urlPath: string): Promise<{ status: number; type: string; body: Buffer | string }> {
  const rel = normalize(decodeURIComponent(urlPath.split('?')[0]) === '/' ? '/index.html' : decodeURIComponent(urlPath.split('?')[0]));
  const file = join(dist, rel);
  if (!file.startsWith(dist + sep)) return { status: 404, type: 'text/plain', body: 'not found' };
  try {
    return { status: 200, type: TYPES[extname(file)] ?? 'application/octet-stream', body: await readFile(file) };
  } catch {
    const built = await readFile(join(dist, 'index.html')).then(() => true, () => false);
    return built ? { status: 404, type: 'text/plain', body: 'not found' } : { status: 503, type: 'text/plain', body: 'office is not built: run npm --prefix office run build' };
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4173);
  createServer(async (req, res) => {
    try {
      if (req.url === '/data') {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ tickets: await Promise.all((await collect(orca)).map(async (t) => t.prUrl ? { ...t, ci: await ciMark(t.prUrl) } : t)) }));
      } else {
        const r = await staticFile(fileURLToPath(new URL('./dist', import.meta.url)), req.url ?? '/');
        res.statusCode = r.status; res.setHeader('content-type', r.type); res.end(r.body);
      }
    } catch (e) {
      res.statusCode = 503;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: (e as Error).message }));
    }
  }).listen(port, '127.0.0.1', () => console.log(`office on http://localhost:${port}`));
}
