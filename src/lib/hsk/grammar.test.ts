import { describe, expect, it } from 'vitest';
import { nextWordFor, POINTS, usable, usableOf } from './grammar';
import { book, TAUGHT, upTo } from './testing';

const all = POINTS.flatMap((p) => p.sentences);

describe('grammar sentences', () => {
  it('open only when their words are learnt', () => {
    const suizhe = POINTS.find((p) => p.id === 'suizhe')!;
    expect(usableOf(suizhe, upTo(100))).toEqual([]);
    expect(nextWordFor(suizhe, upTo(100))).toBe(book.idOf.get('随着'));
    expect(usableOf(suizhe, upTo(TAUGHT.length))).toHaveLength(suizhe.sentences.length);
  });

  it('give weeks of new points from the start, and all of them open with the HSK4 words', () => {
    expect(POINTS.filter((p) => usableOf(p, new Set()).length >= 3).length).toBeGreaterThanOrEqual(40);
    expect(all.every((s) => usable(s, upTo(TAUGHT.length)))).toBe(true);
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
