import { describe, expect, it } from 'vitest';
import { TOPICS } from '.';
import { ROUNDS, hideOrder, maskSentence, splitTail, unitById, unitsOf } from './memorize';

const s = 'I first knew about it through social media, where I saw countless photos of its beautiful beaches.';

describe('học thuộc · chữ biến mất dần', () => {
  it('shows everything in round 1, hides 30 % then 60 % (the 60 % includes the 30 %), then first letters, then only the outline', () => {
    const r = (n: number) => maskSentence(s, ROUNDS[n - 1]!, 'seed');
    expect(r(1).every((p) => !p.hidden)).toBe(true);
    const h2 = r(2).flatMap((p, i) => (p.hidden ? [i] : []));
    const h3 = r(3).flatMap((p, i) => (p.hidden ? [i] : []));
    const words = s.split(' ').length;
    expect(h2.length).toBe(Math.round(words * 0.3));
    expect(h3.length).toBe(Math.round(words * 0.6));
    for (const i of h2) expect(h3).toContain(i);
    expect(r(4).map((p) => p.text).join(' ')).toBe('I f____ k___ a____ i_ t______ s_____ m____, w____ I s__ c________ p_____ o_ i__ b________ b______.');
    expect(ROUNDS[4]!.hide).toBe('outline');
  });

  it('hides content words before small words like "the", "of", "I"', () => {
    const words = s.split(' ');
    const first = hideOrder(words, 'x').slice(0, 6).map((i) => words[i]!.replace(/[^a-z]/gi, '').toLowerCase());
    for (const w of first) expect(['i', 'it', 'of', 'its', 'the']).not.toContain(w);
  });

  it('keeps punctuation out of a blank', () => {
    expect(splitTail('beaches.')).toEqual({ word: 'beaches', tail: '.' });
    expect(splitTail("year's,")).toEqual({ word: "year's", tail: ',' });
  });

  it('has Part 1 questions, the whole Part 2 and Part 3 questions to learn for each of the 5 topics', () => {
    for (const t of TOPICS) {
      const u = unitsOf(t);
      expect(u.filter((x) => x.id === 'p2')).toHaveLength(1);
      expect(u.find((x) => x.id === 'p2')!.lines.length).toBeGreaterThanOrEqual(9);
      expect(u.filter((x) => x.part === 1).length).toBeGreaterThanOrEqual(4);
      expect(u.filter((x) => x.part === 3).length).toBeGreaterThanOrEqual(5);
    }
    expect(unitById('city-danang', 'p2')?.outline.length).toBeGreaterThan(5);
  });
});
