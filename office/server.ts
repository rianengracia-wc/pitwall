import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { toTickets, type Ticket } from './tickets.ts';

const exec = promisify(execFile);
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

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4173);
  createServer(async (req, res) => {
    try {
      if (req.url === '/data') {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ tickets: await collect(orca) }));
      } else {
        res.setHeader('content-type', 'text/html');
        res.end(await readFile(new URL('./office.html', import.meta.url)));
      }
    } catch (e) {
      res.statusCode = 503;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: (e as Error).message }));
    }
  }).listen(port, '127.0.0.1', () => console.log(`office on http://localhost:${port}`));
}
