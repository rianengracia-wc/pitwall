import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTickets } from './tickets.ts';

const item = (o: Record<string, unknown>) => ({ uid: 'u', number: 1, title: 'T', status: 'in-progress', description: null, links: [], ...o });
const state = (o: Record<string, unknown>, workers: unknown[] = []) => toTickets([item(o)], workers)[0].state;

test('state comes from item status, in either spelling', () => {
  assert.equal(state({ status: 'planned' }), 'planned');
  assert.equal(state({ status: 'in-progress' }), 'building');
  assert.equal(state({ status: 'in_progress' }), 'building');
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

test('in-progress with a live linked worker is fixing; a dead worker stays building; other statuses ignore the worker', () => {
  const links = [{ kind: 'dispatch', ref: 'ctx_1' }];
  assert.equal(state({ status: 'in_progress', links }, [{ dispatchId: 'ctx_1', liveness: 'alive' }]), 'fixing');
  assert.equal(state({ status: 'in_progress', links }, [{ dispatchId: 'ctx_1', liveness: 'exited' }]), 'building');
  assert.equal(state({ status: 'waiting', links }, [{ dispatchId: 'ctx_1', liveness: 'alive' }]), 'waiting');
});

test('worker is alive when its linked dispatch has not exited; PR url comes from the pr link', () => {
  const links = [{ kind: 'dispatch', ref: 'ctx_1' }, { kind: 'pr', ref: 'acme/app#7' }];
  const alive = toTickets([item({ links })], [{ dispatchId: 'ctx_1', liveness: 'alive' }])[0];
  assert.equal(alive.workerAlive, true);
  assert.equal(alive.prUrl, 'https://github.com/acme/app/pull/7');
  const gone = toTickets([item({ links })], [{ dispatchId: 'ctx_1', liveness: 'exited' }])[0];
  assert.equal(gone.workerAlive, false);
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
