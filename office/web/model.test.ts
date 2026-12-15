import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slots, stationFor, stepOf, tint, applyFilter, ZONES } from './model.ts';
import type { Ticket } from '../tickets.ts';

const t = (id: string, state: Ticket['state'], project = 'a'): Ticket => ({ id, project, title: id, state, workerAlive: false });

test('slots numbers tickets within their state, in input order', () => {
  const s = slots([t('1', 'in-progress'), t('2', 'waiting'), t('3', 'in-progress')]);
  assert.deepEqual(s.get('1'), { state: 'in-progress', index: 0 });
  assert.deepEqual(s.get('3'), { state: 'in-progress', index: 1 });
  assert.deepEqual(s.get('2'), { state: 'waiting', index: 0 });
});

test('stationFor starts at the position centre and spreads outward', () => {
  const [cx, cz] = ZONES['in-progress'], d = (i: number) => Math.hypot(stationFor('in-progress', i)[0] - cx, stationFor('in-progress', i)[1] - cz);
  assert.ok(d(0) < 0.5);
  for (let i = 1; i < 6; i++) assert.ok(d(i) >= d(i - 1) - 1e-9);
});

test('stepOf maps in-progress to the building step, waiting to review and done to the last', () => {
  assert.equal(stepOf('in-progress'), 1);
  assert.equal(stepOf('waiting'), 2);
  assert.equal(stepOf('done'), 3);
});

test('tint is stable per project and differs between projects', () => {
  const projects = ['alpha', 'beta'];
  assert.equal(tint('alpha', projects), tint('alpha', projects));
  assert.notEqual(tint('alpha', projects), tint('beta', projects));
  assert.match(tint('alpha', projects), /^#[0-9a-f]{6}$/i);
});

test('applyFilter keeps one project and caps done at 8', () => {
  const tickets = [t('1', 'in-progress', 'beta'), t('2', 'in-progress', 'alpha'), ...Array.from({ length: 10 }, (_, i) => t('d' + i, 'done', 'beta'))];
  const out = applyFilter(tickets, 'beta');
  assert.ok(out.every((x) => x.project === 'beta'));
  assert.equal(out.filter((x) => x.state === 'done').length, 8);
  assert.equal(applyFilter(tickets, 'all').length, 2 + 8);
});

test('applyFilter by who keeps only needs-you or waiting', () => {
  const tickets = [t('1', 'needs-you'), t('2', 'waiting'), t('3', 'in-progress')];
  assert.deepEqual(applyFilter(tickets, 'all', 'needs-you').map((x) => x.id), ['1']);
  assert.deepEqual(applyFilter(tickets, 'all', 'waiting').map((x) => x.id), ['2']);
  assert.equal(applyFilter(tickets, 'all', 'all').length, 3);
});
