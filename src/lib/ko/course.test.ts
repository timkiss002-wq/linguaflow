import { describe, expect, it } from 'vitest';
import { COURSE, COURSE_WORDS, grammarQuestions, PARTS, reviewQuestions, sessionDate, talkQuestions, talkSentences, typeable, wordQuestions, sameKo } from './course';

describe('Korean TOPIK I course', () => {
  it('has 60 sessions with words, grammar points and a dialogue each', () => {
    expect(COURSE.map((l) => l.n)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
    expect(COURSE_WORDS.length).toBeGreaterThanOrEqual(1300);
    expect(new Set(COURSE_WORDS.map((w) => w.id)).size).toBe(COURSE_WORDS.length);
    for (const l of COURSE) {
      expect(l.words.length, `buổi ${l.n}`).toBeGreaterThanOrEqual(18);
      expect(l.grammar.length).toBeGreaterThanOrEqual(1);
      expect(l.dialogue.length).toBeGreaterThanOrEqual(4);
      for (const w of l.words) expect(w.id).toMatch(/^ko-[a-z0-9-]+$/);
      for (const g of l.grammar) for (const q of g.quiz) expect(q.options[q.answer]).toBeTruthy();
      expect(talkSentences(l).length, `buổi ${l.n}`).toBeGreaterThanOrEqual(6);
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
      expect(grammarQuestions(l, 1).length, `buổi ${l.n}`).toBeGreaterThanOrEqual(6);
      for (const q of talkQuestions(l, 3))
        if (q.kind === 'tiles') {
          expect([...q.tiles].sort()).toEqual([...q.answer].sort());
          if (q.answer.length > 1) expect(q.tiles.join(' ')).not.toBe(q.answer.join(' '));
        }
    }
    expect(sameKo('학생이에요.', '학생이에요')).toBe(true);
  });
  it('has four parts of 15 minutes and a review made from earlier sessions', () => {
    expect(PARTS.map((p) => p.id)).toEqual(['words', 'grammar', 'talk', 'review']);
    for (const l of COURSE) {
      const qs = reviewQuestions(l, 5);
      expect(qs.length, `buổi ${l.n}`).toBeGreaterThanOrEqual(15);
      expect(new Set(qs.map((q) => q.key)).size).toBe(qs.length);
    }
  });
  it('puts sessions on Tuesdays and Saturdays, from 22 Dec 2026', () => {
    expect(sessionDate(1).toISOString().slice(0, 10)).toBe('2026-12-22');
    expect(sessionDate(2).toISOString().slice(0, 10)).toBe('2026-12-26');
    expect(sessionDate(3).toISOString().slice(0, 10)).toBe('2026-12-29');
    for (const l of COURSE) expect([2, 6]).toContain(sessionDate(l.n).getUTCDay());
  });
});
