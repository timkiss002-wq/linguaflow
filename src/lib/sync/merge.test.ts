import { describe, expect, it } from 'vitest';
import { mergeProgress } from './merge';

describe('mergeProgress', () => {
  it('keeps chapters passed on either device', () => {
    const a = { 'g-1': { score: 9, total: 10, at: '2026-12-15T01:00:00Z' } };
    const b = { 'v-1': { score: 8, total: 10, at: '2026-12-14T01:00:00Z' } };
    expect(mergeProgress(a, b)).toEqual({ ...a, ...b });
  });
  it('takes the later result for the same chapter', () => {
    const old = { c: { score: 5, total: 10, at: '2026-12-14T00:00:00Z' } };
    const late = { c: { score: 9, total: 10, at: '2026-12-15T00:00:00Z' } };
    expect(mergeProgress(old, late)).toEqual(late);
    expect(mergeProgress(late, old)).toEqual(late);
  });
  it('joins lists without repeats', () => {
    expect(mergeProgress({ placements: [{ a: 1 }] }, { placements: [{ a: 1 }, { a: 2 }] })).toEqual({ placements: [{ a: 1 }, { a: 2 }] });
  });
  it('uses the other side when one is missing', () => {
    expect(mergeProgress(undefined, { x: 1 })).toEqual({ x: 1 });
    expect(mergeProgress({ x: 1 }, undefined)).toEqual({ x: 1 });
  });
});
