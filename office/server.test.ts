import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collect } from './server.ts';

const json = (result: unknown) => JSON.stringify({ ok: true, result });

test('collect asks for each bot\'s items plus the worker list and returns tickets', async () => {
  const calls: string[] = [];
  const run = async (args: string[]) => {
    calls.push(args.join(' '));
    if (args[0] === 'bot' && args[1] === 'list') return json({ bots: [{ name: 'A bot' }, { name: 'B bot' }] });
    if (args[0] === 'bot' && args[1] === 'item') return json({ items: [{ uid: args[4], title: 'x', status: 'waiting', links: [] }] });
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
  assert.equal(tickets[0].state, 'waiting');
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

import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { staticFile } from './server.ts';

test('staticFile serves index.html for / from the dist folder', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'dist-'));
  await writeFile(join(dist, 'index.html'), '<p>hi</p>');
  const r = await staticFile(dist, '/');
  assert.equal(r.status, 200);
  assert.equal(r.type, 'text/html');
  assert.equal(String(r.body), '<p>hi</p>');
  assert.equal((await staticFile(dist, '/../../etc/passwd')).status, 404);
  await rm(dist, { recursive: true });
});

test('staticFile says how to build when dist is missing', async () => {
  const r = await staticFile(join(tmpdir(), 'no-such-dist-xyz'), '/');
  assert.equal(r.status, 503);
  assert.match(String(r.body), /npm --prefix office run build/);
});

import { ciMark } from './server.ts';

test('ciMark reads the check rollup, caches 60 s, and fails quietly', async () => {
  let calls = 0;
  const roll = (c: object[]) => async () => { calls++; return JSON.stringify({ statusCheckRollup: c }); };
  assert.equal(await ciMark('u1', roll([{ conclusion: 'SUCCESS' }, { conclusion: 'SKIPPED' }]), 0), 'pass');
  assert.equal(await ciMark('u1', roll([{ conclusion: 'FAILURE' }]), 59_000), 'pass');
  assert.equal(calls, 1);
  assert.equal(await ciMark('u1', roll([{ conclusion: 'FAILURE' }]), 61_000), 'fail');
  assert.equal(await ciMark('u2', roll([{ status: 'IN_PROGRESS' }]), 0), undefined);
  assert.equal(await ciMark('u3', async () => { throw new Error('gh missing'); }, 0), undefined);
});
