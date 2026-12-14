import { describe, expect, it } from 'vitest';
import { nextWordFor, POINTS, rightOrder, scramble, usableOf } from './grammar';

const first = (n: number) => new Set(Array.from({ length: n }, (_, i) => `h4-${String(i + 1).padStart(4, '0')}`));

describe('grammar sentences', () => {
  it('open only when their words are learnt', () => {
    const zhiyao = POINTS.find((p) => p.id === 'zhiyao')!;
    expect(usableOf(zhiyao, first(100))).toEqual([]);
    expect(nextWordFor(zhiyao, first(100))).toBe('h4-0571');
    expect(usableOf(zhiyao, first(600))).toHaveLength(3);
  });

  it('has sentences to build with the first 100 words', () => {
    expect(POINTS.flatMap((p) => usableOf(p, first(100))).length).toBeGreaterThan(50);
  });

  it('checks the order, never offering it ready-made', () => {
    for (const p of POINTS) {
      for (const s of p.sentences) {
        expect(rightOrder(s, s.parts), s.zh).toBe(true);
        for (let seed = 0; seed < 5; seed++) expect(scramble(s, seed).join('')).not.toBe(s.parts.join(''));
      }
    }
    const s = POINTS[0]!.sentences[0]!;
    expect(rightOrder(s, [...s.parts].reverse())).toBe(false);
  });
});
