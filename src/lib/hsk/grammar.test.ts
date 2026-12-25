import { describe, expect, it } from 'vitest';
import { nextWordFor, POINTS, usable, usableOf } from './grammar';

const first = (n: number) => new Set(Array.from({ length: n }, (_, i) => `h4-${String(i + 1).padStart(4, '0')}`));
const all = POINTS.flatMap((p) => p.sentences);

describe('grammar sentences', () => {
  it('open only when their words are learnt', () => {
    const zhiyao = POINTS.find((p) => p.id === 'zhiyao')!;
    expect(usableOf(zhiyao, first(100))).toEqual([]);
    expect(nextWordFor(zhiyao, first(100))).toBe('h4-0571');
    expect(usableOf(zhiyao, first(600))).toHaveLength(zhiyao.sentences.length);
  });

  it('give weeks of new points already with the first 100 words, and all of them open with the whole list', () => {
    expect(POINTS.filter((p) => usableOf(p, first(100)).length >= 3).length).toBeGreaterThanOrEqual(40);
    expect(all.every((s) => usable(s, first(600)))).toBe(true);
  });

  it('are in 4–6 pieces that spell the sentence; every point has a note and examples that are not exercises', () => {
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    const texts = new Set(all.map((s) => s.zh));
    expect(texts.size).toBe(all.length);
    for (const s of all) {
      expect(s.zh.replace(/[。？！]$/, ''), s.id).toBe(s.parts.join(''));
      expect(s.parts.length, s.id).toBeGreaterThanOrEqual(4);
      expect(s.parts.length, s.id).toBeLessThanOrEqual(6);
      expect(s.vi, s.id).toMatch(/[.?!]$/);
    }
    for (const p of POINTS) {
      expect(p.note, p.id).toBeTruthy();
      expect(p.examples.length, p.id).toBeGreaterThanOrEqual(2);
      expect(p.examples.some((e) => texts.has(e.zh)), p.id).toBe(false);
    }
  });
});
