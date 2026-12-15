import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTickets } from './tickets.ts';

const item = (o: Record<string, unknown>) => ({ uid: 'u', number: 1, title: 'T', status: 'in-progress', description: null, links: [], ...o });
const state = (o: Record<string, unknown>, workers: unknown[] = []) => toTickets([item(o)], workers)[0].state;

test('state comes from item status, in either spelling', () => {
  assert.equal(state({ status: 'planned' }), 'planned');
  assert.equal(state({ status: 'in-progress' }), 'in-progress');
  assert.equal(state({ status: 'in_progress' }), 'in-progress');
  assert.equal(state({ status: 'waiting' }), 'waiting');
  assert.equal(state({ status: 'needs-you' }), 'needs-you');
  assert.equal(state({ status: 'needs_you' }), 'needs-you');
  assert.equal(state({ status: 'done' }), 'done');
  assert.equal(state({ status: 'canceled' }), 'done');
});

test('a pr link or a title prefix never changes the state; the title is kept as is', () => {
  const links = [{ kind: 'pr', ref: 'acme/app#7' }];
  for (const status of ['planned', 'in_progress', 'waiting', 'needs_you', 'done']) {
    assert.equal(state({ status, links }), state({ status }), status);
  }
  const [t] = toTickets([item({ title: '[qa] Add stats', status: 'planned' })], []);
  assert.equal(t.state, 'planned');
  assert.equal(t.title, '[qa] Add stats');
});

test('in-progress is one state whether or not a worker is linked', () => {
  const links = [{ kind: 'dispatch', ref: 'ctx_1' }];
  assert.equal(state({ status: 'in_progress', links }, [{ dispatchId: 'ctx_1', liveness: 'live', state: 'ready' }]), 'in-progress');
  assert.equal(state({ status: 'in_progress', links }, [{ dispatchId: 'ctx_1', liveness: 'exited' }]), 'in-progress');
  assert.equal(state({ status: 'waiting', links }, [{ dispatchId: 'ctx_1', liveness: 'live' }]), 'waiting');
});

test('worker is active only while its linked dispatch is live and not finished; PR url comes from the pr link', () => {
  const links = [{ kind: 'dispatch', ref: 'ctx_1' }, { kind: 'pr', ref: 'acme/app#7' }];
  const alive = toTickets([item({ links })], [{ dispatchId: 'ctx_1', liveness: 'live', state: 'ready' }])[0];
  assert.equal(alive.workerAlive, true);
  assert.equal(alive.prUrl, 'https://github.com/acme/app/pull/7');
  const gone = toTickets([item({ links })], [{ dispatchId: 'ctx_1', liveness: 'exited' }])[0];
  assert.equal(gone.workerAlive, false);
  const done = toTickets([item({ links })], [{ dispatchId: 'ctx_1', liveness: 'live', state: 'succeeded' }])[0];
  assert.equal(done.workerAlive, false);
});

test('fix round is read from the description', () => {
  assert.equal(toTickets([item({ description: 'CI red, fix round 3 of 5' })], [])[0].fixRound, 3);
});

test('empty input gives no tickets', () => {
  assert.deepEqual(toTickets([], []), []);
});

test('a pr link that is not http(s) or owner/repo#n gives no prUrl', () => {
  const links = [{ kind: 'pr', ref: 'javascript:alert(1)' }];
  assert.equal(toTickets([item({ links })], [])[0].prUrl, undefined);
});

test('project is the owning bot name without a trailing " bot"; missing owner gives "unknown"', () => {
  assert.equal(toTickets([item({ owner: { name: 'pitwall-sandbox-2 bot' } })], [])[0].project, 'pitwall-sandbox-2');
  assert.equal(toTickets([item({ owner: { name: 'Pitwall Bot' } })], [])[0].project, 'Pitwall');
  assert.equal(toTickets([item({})], [])[0].project, 'unknown');
});

test('since is the wait start for waiting items, else updatedAt; waitNote only when waiting, first line', () => {
  const w = { text: 'Owner left PR open\nmore', at: 50 };
  const [a, b, c] = toTickets([item({ status: 'waiting', wait: w, updatedAt: 99 }), item({ status: 'in-progress', wait: w, updatedAt: 99 }), item({ status: 'done' })], []);
  assert.deepEqual([a.since, a.waitNote], [50, 'Owner left PR open']);
  assert.deepEqual([b.since, b.waitNote], [99, undefined]);
  assert.deepEqual([c.since, c.waitNote], [undefined, undefined]);
});

test('a waiting item older than STALE_MS is stale, a recent or non-waiting one is not', async () => {
  const { STALE_MS } = await import('./tickets.ts');
  const now = 10 * STALE_MS, mk = (status: string, at: number) => ({ uid: status + at, title: 'x', status, wait: { at }, updatedAt: at });
  const [old, fresh, busy] = toTickets([mk('waiting', now - STALE_MS - 1), mk('waiting', now - 1000), mk('in-progress', 0)], [], now);
  assert.equal(old.stale, true);
  assert.equal(fresh.stale, false);
  assert.equal(busy.stale, false);
});
