import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collect } from './server.ts';

const json = (result: unknown) => JSON.stringify({ ok: true, result });

test('collect asks for each bot\'s items plus the worker list and returns tickets', async () => {
  const calls: string[] = [];
  const run = async (args: string[]) => {
    calls.push(args.join(' '));
    if (args[0] === 'bot' && args[1] === 'list') return json({ bots: [{ name: 'A bot' }, { name: 'B bot' }] });
    if (args[0] === 'bot' && args[1] === 'item') return json({ items: [{ uid: args[4], title: '[qa] x', status: 'in-progress', links: [] }] });
    return json({ workers: [] });
  };
  const tickets = await collect(run);
  assert.deepEqual(calls, [
    'bot list --json',
    'bot item list --bot A bot --all --json',
    'bot item list --bot B bot --all --json',
    'orchestration worker-list --json',
  ]);
  assert.equal(tickets.length, 2);
  assert.equal(tickets[0].state, 'qa');
});

test('collect rejects when orca fails', async () => {
  await assert.rejects(collect(async () => { throw new Error('orca not running'); }), /orca not running/);
});

test('collect rejects when orca answers ok:false', async () => {
  await assert.rejects(collect(async () => JSON.stringify({ ok: false, error: { message: 'nope' } })), /nope/);
});

test('collect rejects when orca does not answer in time', async () => {
  await assert.rejects(collect(() => new Promise<string>(() => {}), 50), /timed out/);
});
