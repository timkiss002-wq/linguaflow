import { describe, expect, it } from 'vitest';
import { ANSWERS, choose } from './index';

describe('daily answers', () => {
  it('has a bank of three-sentence answers with Vietnamese', () => {
    expect(ANSWERS.length).toBeGreaterThanOrEqual(60);
    for (const a of ANSWERS) {
      expect(a.lines.length).toBeGreaterThanOrEqual(3);
      for (const l of a.lines) expect(l.vi && l.en[0]).toBeTruthy();
    }
    expect(new Set(ANSWERS.map((a) => a.id)).size).toBe(ANSWERS.length);
  });
  it('takes new answers in order, one earlier mistake first, and starts over when the bank is done', () => {
    const bank = ['a', 'b', 'c', 'd', 'e', 'f'];
    expect(choose({ used: [], wrong: {}, sets: {} }, '2026-12-07', bank, 4)).toEqual(['a', 'b', 'c', 'd']);
    expect(choose({ used: ['a', 'b', 'c', 'd'], wrong: { b: '2026-12-07' }, sets: {} }, '2026-12-08', bank, 4)).toEqual(['b', 'e', 'f', 'a']);
    // a mistake made today does not come back today
    expect(choose({ used: ['a'], wrong: { a: '2026-12-08' }, sets: {} }, '2026-12-08', bank, 2)).toEqual(['b', 'c']);
  });
});
