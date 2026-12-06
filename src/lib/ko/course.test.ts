import { describe, expect, it } from 'vitest';
import { COURSE, COURSE_WORDS, grammarQuestions, talkQuestions, talkSentences, typeable, wordQuestions, sameKo } from './course';

describe('Korean beginner course 1', () => {
  it('has 30 lessons with words, two grammar points and a dialogue each', () => {
    expect(COURSE.map((l) => l.n)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(COURSE_WORDS.length).toBeGreaterThanOrEqual(600);
    expect(new Set(COURSE_WORDS.map((w) => w.id)).size).toBe(COURSE_WORDS.length);
    for (const l of COURSE) {
      expect(l.words.length, `bài ${l.n}`).toBeGreaterThanOrEqual(18);
      expect(l.grammar.length).toBe(2);
      expect(l.dialogue.length).toBeGreaterThanOrEqual(4);
      for (const w of l.words) expect(w.id).toMatch(/^ko-[a-z0-9-]+$/);
      for (const g of l.grammar) for (const q of g.quiz) expect(q.options[q.answer]).toBeTruthy();
      expect(talkSentences(l).length, `bài ${l.n}`).toBeGreaterThanOrEqual(6);
    }
  });
  it('asks each word three ways, with the right answer among four different options', () => {
    const l = COURSE[0]!;
    const qs = wordQuestions(l.words, 7);
    expect(qs).toHaveLength(l.words.length * 3);
    for (const q of qs)
      if (q.kind === 'choice') {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options[q.answer]).toBeTruthy();
      }
    expect(qs.some((q) => q.kind === 'type')).toBe(true);
    expect(typeable('학생')).toBe(true);
    expect(typeable('만나서 반갑습니다')).toBe(false);
  });
  it('builds grammar and sentence questions; tiles are a shuffle of the sentence', () => {
    for (const l of COURSE) {
      expect(grammarQuestions(l, 1)).toHaveLength(8);
      for (const q of talkQuestions(l, 3))
        if (q.kind === 'tiles') {
          expect([...q.tiles].sort()).toEqual([...q.answer].sort());
          if (q.answer.length > 1) expect(q.tiles.join(' ')).not.toBe(q.answer.join(' '));
        }
    }
    expect(sameKo('학생이에요.', '학생이에요')).toBe(true);
  });
});
