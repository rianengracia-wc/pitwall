import type { Kind } from './blasts.ts';

export type BlastEvent = { kind: Kind; x: number; z: number };
const subs = new Set<(e: BlastEvent) => void>();

/** A tiny bus: effects, shake and sound all listen for the same blasts and shots. */
export const emit = (e: BlastEvent) => subs.forEach((f) => f(e));
export const on = (f: (e: BlastEvent) => void) => { subs.add(f); return () => { subs.delete(f); }; };
