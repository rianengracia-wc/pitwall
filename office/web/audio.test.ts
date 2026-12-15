import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio, gainFor } from './audio.ts';

test('gainFor is at most 1, falls with distance and is zero at 150 units', () => {
  assert.ok(gainFor(0) <= 1 && gainFor(0) > 0.9);
  assert.ok(gainFor(30) > gainFor(90));
  assert.equal(gainFor(150), 0); assert.equal(gainFor(400), 0);
});

test('without a browser audio context every call is a safe no-op, and mute is remembered in memory', () => {
  const a = createAudio();
  a.blast(10); a.shot(10); a.rumble(true); a.unlock();
  a.mute(true); assert.equal(a.muted(), true);
  a.mute(false); assert.equal(a.muted(), false);
});
