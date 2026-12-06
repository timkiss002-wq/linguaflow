import { beforeEach, describe, expect, it } from 'vitest';
import { dayByDate } from '@/lib/roadmap/plan';
import { check, LINES, pick, record, words } from './index';

describe('checking what was said', () => {
  it('compares words, opening contractions and numbers', () => {
    expect(words("I'm fine, thank you!")).toEqual(['i', 'am', 'fine', 'thank', 'you']);
    expect(words('I have 3 cats')).toEqual(['i', 'have', 'three', 'cats']);
    const line = { text: "I'm a bit tired.", alt: ["I'm a little tired."] };
    expect(check(line, ['I am a bit tired']).score).toBe(1);
    expect(check(line, ['I am a little tired']).score).toBe(1);
    const half = check({ text: 'Would you like a cup of coffee?', alt: [] }, ['would you like coffee']);
    expect(half.score).toBeCloseTo(4 / 7, 5);
    expect(half.marks.map((m) => m.ok)).toEqual([true, true, true, false, false, false, true]);
    expect(check(line, []).score).toBe(0);
  });

  it('takes the best of the recogniser alternatives', () => {
    expect(check({ text: 'Where do you work?', alt: [] }, ['were do you walk', 'where do you work']).score).toBe(1);
  });
});

describe('the 30 sentences of a day', () => {
  beforeEach(() => localStorage.clear());

  it('replaces the dialogue translation from 07/12 in the daily path', () => {
    expect(dayByDate('2026-12-08')!.tasks.map((t) => t.kind)).toContain('shadowing');
    expect(dayByDate('2026-12-08')!.tasks.map((t) => t.kind)).not.toContain('translate-dialogue');
    expect(dayByDate('2026-12-04')!.tasks.map((t) => t.kind)).toContain('translate-dialogue');
  });

  it('gives 30 sentences, new ones in order, and brings back the ones said badly or skipped first', () => {
    const d1 = pick('2026-12-07', {});
    expect(d1).toHaveLength(30);
    expect(new Set(d1).size).toBe(30);
    expect(d1[0]).toBe(LINES[0]!.key);
    record(d1[5]!, '2026-12-07', 0.3, false);
    record(d1[6]!, '2026-12-07', 0, true);
    record(d1[7]!, '2026-12-07', 1, false);
    const d2 = pick('2026-12-08');
    expect(d2.slice(0, 2)).toEqual([d1[6], d1[5]]);
    expect(d2).not.toContain(d1[7]);
  });
});
