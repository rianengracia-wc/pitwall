import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTickets } from './tickets.ts';

const item = (o: Record<string, unknown>) => ({ uid: 'u', number: 1, title: 'T', status: 'in-progress', description: null, links: [], ...o });

test('prefix [qa] gives state qa and strips the prefix from the title', () => {
  const [t] = toTickets([item({ title: '[qa] Add stats' })], []);
  assert.equal(t.state, 'qa');
  assert.equal(t.title, 'Add stats');
});

test('no prefix falls back from the item status', () => {
  assert.equal(toTickets([item({ status: 'in-progress' })], [])[0].state, 'building');
  assert.equal(toTickets([item({ status: 'needs-you' })], [])[0].state, 'needs-you');
  assert.equal(toTickets([item({ status: 'in_progress' })], [])[0].state, 'building');
  assert.equal(toTickets([item({ status: 'needs_you' })], [])[0].state, 'needs-you');
  assert.equal(toTickets([item({ status: 'canceled' })], [])[0].state, 'done');
});

test('no prefix, in-progress or needs-you with a pr link is pr-open; without one it is unchanged; waiting and done stay', () => {
  const links = [{ kind: 'pr', ref: 'acme/app#7' }];
  assert.equal(toTickets([item({ status: 'needs_you', links })], [])[0].state, 'pr-open');
  assert.equal(toTickets([item({ status: 'in_progress', links })], [])[0].state, 'pr-open');
  assert.equal(toTickets([item({ status: 'needs_you' })], [])[0].state, 'needs-you');
  assert.equal(toTickets([item({ status: 'waiting', links })], [])[0].state, 'waiting');
  assert.equal(toTickets([item({ status: 'done', links })], [])[0].state, 'done');
  assert.equal(toTickets([item({ status: 'needs_you', title: '[waiting] x', links })], [])[0].state, 'waiting');
});

test('no prefix, a pr link and a live worker is fixing; a dead worker stays pr-open', () => {
  const links = [{ kind: 'pr', ref: 'acme/app#7' }, { kind: 'dispatch', ref: 'ctx_1' }];
  assert.equal(toTickets([item({ status: 'in_progress', links })], [{ dispatchId: 'ctx_1', liveness: 'alive' }])[0].state, 'fixing');
  assert.equal(toTickets([item({ status: 'in_progress', links })], [{ dispatchId: 'ctx_1', liveness: 'exited' }])[0].state, 'pr-open');
});

test('unknown prefix [wip] is read as no prefix and kept in the title', () => {
  const [t] = toTickets([item({ title: '[wip] x', status: 'planned' })], []);
  assert.equal(t.state, 'planned');
  assert.equal(t.title, '[wip] x');
});

test('a bracket mid-title is not a state', () => {
  const [t] = toTickets([item({ title: 'Fix [qa] docs', status: 'waiting' })], []);
  assert.equal(t.state, 'waiting');
  assert.equal(t.title, 'Fix [qa] docs');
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
