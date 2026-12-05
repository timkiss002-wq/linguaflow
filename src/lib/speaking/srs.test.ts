import { beforeEach, describe, expect, it } from 'vitest';
import { DAYS } from '@/lib/roadmap/plan';
import { examSpeakingKeys, isDone } from '@/lib/roadmap/progress';
import { weekMistakeItems } from '@/lib/week-review';
import { SECTION_ORDER } from '.';
import { clearWrong, dueOn, markLearned, markReviewed, nextReview, recordWrong, wrongLines } from './srs';

beforeEach(() => localStorage.clear());
const ctx = { p3Days: new Set<string>() };

describe('Speaking spaced review', () => {
  it('brings an answer back 1, 3, 7 and 14 days after it was learned', () => {
    markLearned('a:b', '2026-12-07');
    expect(nextReview('a:b')).toBe('2026-12-08');
    expect(dueOn('2026-12-07')).toEqual([]);
    expect(dueOn('2026-12-08')).toEqual(['a:b']);
    markReviewed('a:b', '2026-12-08');
    expect(nextReview('a:b')).toBe('2026-12-10');
    markReviewed('a:b', '2026-12-10');
    expect(nextReview('a:b')).toBe('2026-12-14');
    markReviewed('a:b', '2026-12-14');
    expect(nextReview('a:b')).toBe('2026-12-21');
    markReviewed('a:b', '2026-12-21');
    expect(nextReview('a:b')).toBeUndefined();
    expect(dueOn('2027-01-30')).toEqual([]);
  });

  it('logs wrong sentences once, and forgets them when right again', () => {
    recordWrong('a:b', [1, 3], '2026-12-08');
    recordWrong('a:b', [1], '2026-12-09');
    expect(wrongLines('a:b')).toEqual([1, 3]);
    clearWrong('a:b', [1]);
    expect(wrongLines('a:b')).toEqual([3]);
  });
});

describe('Speaking on the path', () => {
  it('learns the 5 topics in the exam sprint, then the daily Speaking only reviews (weekdays from 21/12)', () => {
    const tasks = DAYS.flatMap((d) => d.tasks.filter((t) => t.kind === 'speaking-daily').map((t) => ({ d, t })));
    expect(tasks[0]!.d.date).toBe('2026-12-21');
    for (const { d, t } of tasks) {
      expect([0, 6]).not.toContain(d.weekday);
      expect(t.speaking?.learn).toBeUndefined();
    }
    const exam = DAYS.flatMap((d) => d.tasks.filter((t) => t.kind === 'exam-speaking'));
    const learnt = exam.flatMap((t) => (t.exam?.speaking && 'learn' in t.exam.speaking ? examSpeakingKeys(t.exam.speaking.learn.topic, t.exam.speaking.learn.part) : []));
    expect(new Set(learnt)).toEqual(new Set(SECTION_ORDER.map((x) => x.key)));
  });

  it('a Speaking day of the sprint is done when its answers are learned', () => {
    const t = DAYS.find((d) => d.date === '2026-12-06')!.tasks.find((x) => x.kind === 'exam-speaking')!;
    expect(isDone(t, ctx)).toBe(false);
    const sp = t.exam!.speaking!;
    if ('learn' in sp) for (const k of examSpeakingKeys(sp.learn.topic, sp.learn.part)) markLearned(k, '2026-12-06');
    expect(isDone(t, ctx)).toBe(true);
  });

  it('puts Speaking sentences wrong this week into the weekend review', () => {
    const key = SECTION_ORDER[0]!.key;
    recordWrong(key, [1], '2026-12-09');
    recordWrong(key, [0], '2026-12-02');
    expect(weekMistakeItems('2026-12-12').map((i) => i.key)).toEqual([`sp:${key}:1`]);
  });
});
