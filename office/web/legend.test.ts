import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATE_COLOR } from './colors.ts';
import { PALETTE } from './model.ts';
import { PLACES, summarize, feedFor, pushFeed, labelFade, nearest, type FeedItem } from './legend.ts';
import type { State, Ticket } from '../tickets.ts';

const t = (id: string, state: State, extra: Partial<Ticket> = {}): Ticket => ({ id, project: 'a', title: id.toUpperCase(), state, workerAlive: false, ...extra });
const STATES = Object.keys(STATE_COLOR) as State[];

test('the eight state colours are exact and distinct', () => {
  assert.deepEqual(STATE_COLOR, { planned: '#5B8DEF', 'in-progress': '#17E0B5', fixing: '#FF9F43', qa: '#FF4655', 'pr-open': '#C77DFF', waiting: '#8aa0b4', 'needs-you': '#FFD34E', done: '#7BD88F' });
  assert.equal(new Set(Object.values(STATE_COLOR)).size, 8);
});

test('places carry the exact names and plain words', () => {
  assert.deepEqual(PLACES.qa, { name: 'QA RANGE', plain: 'testing' });
  assert.deepEqual(PLACES.fixing, { name: 'REPAIR DEPOT', plain: 'fixing' });
  assert.deepEqual(PLACES.planned, { name: 'COMMAND POST', plain: 'planning' });
  assert.deepEqual(PLACES['in-progress'], { name: 'SUPPLY YARD', plain: 'in progress' });
  assert.deepEqual(PLACES['pr-open'], { name: 'CHECKPOINT', plain: 'in review' });
  assert.deepEqual(PLACES.waiting, { name: 'REST AREA', plain: 'in review / waiting' });
  assert.deepEqual(PLACES['needs-you'], { name: 'ALERT MAST', plain: 'needs you' });
  assert.deepEqual(PLACES.done, { name: 'LANDING ZONE', plain: 'shipped' });
});

test('summarize counts tickets and live workers per state, with zeros for empty states', () => {
  const s = summarize([t('1', 'qa', { workerAlive: true }), t('2', 'qa'), t('3', 'done')]);
  assert.deepEqual(s.qa, { count: 2, alive: 1 });
  assert.deepEqual(s.done, { count: 1, alive: 0 });
  for (const k of STATES) assert.ok(k in s);
  assert.deepEqual(summarize([]).fixing, { count: 0, alive: 0 });
});

test('feedFor is empty on first load and when nothing changed', () => {
  const list = [t('1', 'qa')];
  assert.deepEqual(feedFor(null, list), []);
  assert.deepEqual(feedFor(list, [t('1', 'qa')]), []);
});

test('a state change gives exactly one line naming the place', () => {
  const f = feedFor([t('1', 'in-progress')], [t('1', 'qa')]);
  assert.equal(f.length, 1);
  assert.equal(f[0].text, '1 moved to QA RANGE (testing)');
  assert.equal(f[0].state, 'qa');
  assert.equal(f[0].ticketId, '1');
});

test('a fix-round increase gives exactly one CI line', () => {
  const f = feedFor([t('1', 'fixing', { fixRound: 1 })], [t('1', 'fixing', { fixRound: 2 })]);
  assert.equal(f.length, 1);
  assert.match(f[0].text, /CI failed on 1: round 2/);
});

test('a new ticket after first load gives one appeared line', () => {
  const f = feedFor([t('1', 'qa')], [t('1', 'qa'), t('2', 'planned')]);
  assert.equal(f.length, 1);
  assert.equal(f[0].text, '2 appeared at COMMAND POST');
});

test('pushFeed keeps the newest 8 and drops a duplicate id', () => {
  const item = (n: number): FeedItem => ({ id: String(n), text: String(n), state: 'qa', ticketId: String(n) });
  let feed: FeedItem[] = [];
  for (let i = 0; i < 12; i++) feed = pushFeed(feed, [item(i)]);
  assert.equal(feed.length, 8);
  assert.equal(feed[0].id, '11');
  assert.equal(pushFeed(feed, [item(11)]).length, 8);
  assert.equal(pushFeed(feed, [item(11)])[0].id, '11');
});

test('labelFade follows the distance rules and never increases with distance', () => {
  assert.equal(labelFade(0, 'agent'), 1); assert.equal(labelFade(50, 'agent'), 1); assert.equal(labelFade(90, 'agent'), 0);
  const mid = labelFade(70, 'agent'); assert.ok(mid > 0 && mid < 1);
  assert.equal(labelFade(280, 'zone'), 1); assert.equal(labelFade(400, 'zone'), 0);
  for (const kind of ['agent', 'zone'] as const) { let last = 1; for (let d = 0; d <= 500; d += 5) { const f = labelFade(d, kind); assert.ok(f <= last + 1e-9, `${kind} ${d}`); last = f; } }
});

test('nearest returns the n closest items in order', () => {
  const items = [{ x: 10, z: 0 }, { x: 1, z: 0 }, { x: 5, z: 0 }, { x: 3, z: 0 }];
  assert.deepEqual(nearest(items, [0, 0], 2).map((i) => i.x), [1, 3]);
});

test('a ticket that goes back to an earlier state still gets its own feed line', () => {
  let feed: FeedItem[] = [];
  feed = pushFeed(feed, feedFor([t('1', 'in-progress')], [t('1', 'waiting')], 1));
  feed = pushFeed(feed, feedFor([t('1', 'waiting')], [t('1', 'in-progress')], 2));
  feed = pushFeed(feed, feedFor([t('1', 'in-progress')], [t('1', 'waiting')], 3));
  assert.equal(feed.length, 3);
  assert.equal(new Set(feed.map((i) => i.id)).size, 3);
});

test('project colours never reuse a state colour', () => {
  const states = new Set(Object.values(STATE_COLOR).map((c) => c.toLowerCase()));
  for (const c of PALETTE) assert.equal(states.has(c.toLowerCase()), false, c);
  assert.equal(new Set(PALETTE.map((c) => c.toLowerCase())).size, PALETTE.length);
});
