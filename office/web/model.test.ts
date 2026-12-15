import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slots, stationFor, stepOf, tint, applyFilter } from './model.ts';
import type { Ticket } from '../tickets.ts';

const t = (id: string, state: Ticket['state'], project = 'a'): Ticket => ({ id, project, title: id, state, workerAlive: false });

test('slots numbers tickets within their state, in input order', () => {
  const s = slots([t('1', 'building'), t('2', 'qa'), t('3', 'building')]);
  assert.deepEqual(s.get('1'), { state: 'building', index: 0 });
  assert.deepEqual(s.get('3'), { state: 'building', index: 1 });
  assert.deepEqual(s.get('2'), { state: 'qa', index: 0 });
});

test('stationFor wraps after three and the next row is 2 units of z further', () => {
  const [x0, z0] = stationFor('building', 0);
  const [x3, z3] = stationFor('building', 3);
  assert.equal(x3, x0);
  assert.equal(z3 - z0, 2);
});

test('stepOf maps fixing to the building step and done to the last', () => {
  assert.equal(stepOf('fixing'), 1);
  assert.equal(stepOf('done'), 4);
});

test('tint is stable per project and differs between projects', () => {
  const projects = ['alpha', 'beta'];
  assert.equal(tint('alpha', projects), tint('alpha', projects));
  assert.notEqual(tint('alpha', projects), tint('beta', projects));
  assert.match(tint('alpha', projects), /^#[0-9a-f]{6}$/i);
});

test('applyFilter keeps one project and caps done at 8', () => {
  const tickets = [t('1', 'building', 'beta'), t('2', 'building', 'alpha'), ...Array.from({ length: 10 }, (_, i) => t('d' + i, 'done', 'beta'))];
  const out = applyFilter(tickets, 'beta');
  assert.ok(out.every((x) => x.project === 'beta'));
  assert.equal(out.filter((x) => x.state === 'done').length, 8);
  assert.equal(applyFilter(tickets, 'all').length, 2 + 8);
});
