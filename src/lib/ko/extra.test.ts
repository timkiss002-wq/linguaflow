import { describe, expect, it } from 'vitest';
import { COURSE, COURSE_WORDS, gapOf, grammarByKey, reviewWordQuestions } from './course';
import { EMPTY_EXTRA, levelFor, openFixes, parseExtra, TASKS, TESTS, withFixes, withTest } from './extra';

describe('examples and replies', () => {
  it('gives every word a sentence and every line of the learner two other replies', () => {
    for (const w of COURSE_WORDS) expect(w.ex && w.exVi, w.ko).toBeTruthy();
    for (const l of COURSE) {
      const me = l.dialogue[1]!.who;
      for (const d of l.dialogue) expect(d.wrong?.length ?? 0, `buổi ${l.n}: ${d.ko}`).toBe(d.who === me ? 2 : 0);
    }
  });
  it('reviews a word in three steps, the second in its sentence when the sentence has the word as it is', () => {
    const words = COURSE[2]!.words;
    const qs = reviewWordQuestions(words, 5);
    expect(qs).toHaveLength(words.length * 3);
    const gaps = qs.slice(words.length, words.length * 2).filter((q) => q.kind === 'choice' && q.prompt.includes('( )'));
    expect(gaps.length).toBeGreaterThan(words.length / 2);
    for (const q of gaps) if (q.kind === 'choice') {
      expect(new Set(q.options).size).toBe(4);
      const w = words.find((x) => x.id === q.key)!;
      expect(q.prompt.replace('( )', q.options[q.answer]!)).toBe(w.ex);
    }
    expect(qs.slice(words.length * 2).every((q) => q.kind !== 'type' || q.quiet)).toBe(true);
    expect(gapOf(COURSE_WORDS.find((w) => w.ko === '가다')!)).toBeNull();
  });
});

describe('TOPIK I practice papers', () => {
  it('has six papers of 8 listening and 12 reading questions with four different options', () => {
    expect(TESTS.map((t) => t.n)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const t of TESTS) {
      expect(t.items.filter((i) => i.part === 'listen')).toHaveLength(8);
      expect(t.items.filter((i) => i.part === 'read')).toHaveLength(12);
      for (const i of t.items) {
        expect(new Set(i.options).size).toBe(4);
        expect(TASKS[i.kind], i.kind).toBeTruthy();
        if (i.kind === '빈칸') expect(i.text.join(' ')).toContain('( )');
        if (i.kind === '순서') expect(i.text).toHaveLength(4);
      }
    }
  });
  it('reads a level from the share of right answers', () => {
    expect([levelFor(7, 20), levelFor(8, 20), levelFor(13, 20), levelFor(14, 20)]).toEqual([0, 1, 1, 2]);
  });
});

describe('what is kept', () => {
  it('asks a missed grammar question again from the next day until it is right', () => {
    const x = withFixes(EMPTY_EXTRA, ['1:g0-0', '1:g0-1'], { '1:g0-0': 1 }, '2027-01-01T03:00:00Z');
    expect(openFixes(x, '2027-01-01')).toEqual([]);
    expect(openFixes(x, '2027-01-02')).toEqual(['1:g0-0']);
    expect(grammarByKey('1:g0-0', 3)?.key).toBe('1:g0-0');
    expect(openFixes(withFixes(x, ['1:g0-0'], {}, '2027-01-02T03:00:00Z'), '2027-01-03')).toEqual([]);
  });
  it('keeps the best result of a paper and survives a broken copy', () => {
    const x = withTest(withTest(EMPTY_EXTRA, 1, 15, 20, 'a'), 1, 9, 20, 'b');
    expect(x.tests[1]!.score).toBe(15);
    expect(parseExtra('{oops')).toEqual(EMPTY_EXTRA);
  });
});
