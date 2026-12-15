import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enemiesFor, MAX_ENEMIES } from './enemies.ts';
import { OBSTACLES, ZONES } from './layout.ts';
import { isWater, MAP, slopeAt } from './terrain.ts';
import type { State, Ticket } from '../../tickets.ts';

const t = (id: string, state: State, extra: Partial<Ticket> = {}): Ticket => ({ id, project: 'a', title: id, state, workerAlive: false, ...extra });

test('a fixing ticket brings one raider per fix round, at least 1 and at most 4', () => {
  assert.equal(enemiesFor([t('a', 'fixing', { fixRound: 3 })]).length, 3);
  assert.equal(enemiesFor([t('a', 'fixing')]).length, 1);
  assert.equal(enemiesFor([t('a', 'fixing', { fixRound: 9 })]).length, 4);
  assert.ok(enemiesFor([t('a', 'fixing', { fixRound: 2 })]).every((e) => e.kind === 'raider'));
});

test('a needs-you ticket brings one scout and other states bring none', () => {
  const e = enemiesFor([t('a', 'needs-you')]);
  assert.equal(e.length, 1); assert.equal(e[0].kind, 'scout');
  for (const s of ['planned', 'in-progress', 'qa', 'pr-open', 'waiting', 'done'] as State[]) assert.equal(enemiesFor([t('a', s)]).length, 0, s);
});

test('there are never more than 12 enemies in all', () => {
  const many = Array.from({ length: 20 }, (_, i) => t(`f${i}`, 'fixing', { fixRound: 4 }));
  assert.equal(MAX_ENEMIES, 12);
  assert.equal(enemiesFor(many).length, 12);
});

test('ids are stable across calls, and removing a ticket removes only its enemies', () => {
  const list = [t('a', 'fixing', { fixRound: 2 }), t('b', 'fixing', { fixRound: 3 })];
  assert.deepEqual(enemiesFor(list).map((e) => e.id), enemiesFor(list).map((e) => e.id));
  const without = enemiesFor([list[1]]);
  const before = enemiesFor(list).filter((e) => e.ticketId === 'b');
  assert.deepEqual(without, before);
  assert.ok(without.every((e) => e.ticketId === 'b'));
});

test('every enemy stands on dry gentle ground, clear of obstacles, inside the map and at least 15 from any position', () => {
  const many = [...Array.from({ length: 20 }, (_, i) => t(`f${i}`, 'fixing', { fixRound: 4 })), ...Array.from({ length: 5 }, (_, i) => t(`n${i}`, 'needs-you'))];
  for (const k of [12, 8]) for (const e of enemiesFor(many.slice(0, k).concat(many.slice(20)))) {
    assert.equal(isWater(e.x, e.z), false); assert.ok(slopeAt(e.x, e.z) < 0.45);
    assert.ok(e.x >= MAP.minX && e.x <= MAP.maxX && e.z >= MAP.minZ && e.z <= MAP.maxZ);
    for (const o of OBSTACLES) assert.ok(Math.hypot(e.x - o.x, e.z - o.z) >= o.r + 1.5, `inside ${o.kind}`);
    for (const [zx, zz] of Object.values(ZONES)) assert.ok(Math.hypot(e.x - zx, e.z - zz) >= 15, 'too close to a position');
  }
});
