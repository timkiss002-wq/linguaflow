import { beforeEach, describe, expect, it } from 'vitest';
import { checkSpeakTranslation } from '@/lib/speaking';
import { DAYS } from '@/lib/roadmap/plan';
import { EXAM_DAYS, EXAM_ESSAYS, ESSAY_ORDER, MOCKS, PHRASE_GROUPS, PHRASE_ORDER, essayLine, essayLineKey, recordAnswers, stillWrong } from '.';

beforeEach(() => localStorage.clear());

describe('exam content', () => {
  it('has 6 Task 1 (bar, line, pie, table, process, map) and 4 Task 2 (opinion, discuss, adv-dis, problem) essays, every answer accepted', () => {
    expect(EXAM_ESSAYS.filter((e) => e.task === 1).map((e) => e.type).sort()).toEqual(['bar', 'line', 'map', 'pie', 'process', 'table']);
    expect(EXAM_ESSAYS.filter((e) => e.task === 2).map((e) => e.type).sort()).toEqual(['advdis', 'discuss', 'opinion', 'problem']);
    for (const e of EXAM_ESSAYS) for (const p of e.paras) for (const l of p.lines) expect(checkSpeakTranslation({ role: '', vi: l.vi, en: l.en }, l.en[0]!).ok, l.en[0]).toBe(true);
    expect(new Set(ESSAY_ORDER)).toEqual(new Set(EXAM_ESSAYS.map((e) => e.id)));
  });

  it('has the phrase groups (trends, comparisons, opinions, counter-arguments, emotions…) with an accepted example each', () => {
    expect(new Set(PHRASE_ORDER)).toEqual(new Set(PHRASE_GROUPS.map((g) => g.id)));
    const emotions = PHRASE_GROUPS.filter((g) => g.skill === 'emotion').flatMap((g) => g.items);
    expect(emotions.filter((p) => p.instead).length).toBeGreaterThan(8);
    for (const g of PHRASE_GROUPS) for (const p of g.items) expect(checkSpeakTranslation({ role: '', vi: p.ex.vi, en: p.ex.en }, p.ex.en[0]!).ok, p.ex.en[0]).toBe(true);
  });
});

describe('exam schedule 06 → 18/12', () => {
  it('every day (weekends too) has Writing, Speaking and phrases; a full essay a day until 15/12; mocks on 13 and 17/12; 19/12 is the test', () => {
    expect(EXAM_DAYS[0]).toBe('2026-12-06');
    expect(EXAM_DAYS.at(-1)).toBe('2026-12-18');
    for (const d of EXAM_DAYS) {
      const kinds = DAYS.find((x) => x.date === d)!.tasks.map((t) => t.kind);
      expect(kinds, d).toEqual(expect.arrayContaining(['exam-speaking', 'exam-phrases']));
      expect(kinds.some((k) => k === 'exam-writing' || k === 'exam-mock'), d).toBe(true);
      expect(kinds, d).not.toContain('week-mistakes');
      expect(kinds, d).not.toContain('writing-daily');
    }
    const essays = DAYS.flatMap((d) => d.tasks.filter((t) => t.exam?.essay).map((t) => [d.date, t.exam!.essay]));
    expect(essays).toHaveLength(10);
    expect(essays.at(-1)![0]).toBe('2026-12-15');
    expect(Object.keys(MOCKS)).toEqual(['2026-12-13', '2026-12-17']);
    expect(DAYS.find((d) => d.date === '2026-12-19')!.tasks.map((t) => t.kind)).toEqual(['rest']);
  });
});

describe('mistakes kept until right', () => {
  it('keeps wrong sentences, most-wrong first, and drops them once right on a first try', () => {
    const e = EXAM_ESSAYS[0]!;
    const [a, b, c] = [essayLineKey(e, 0, 0), essayLineKey(e, 1, 0), essayLineKey(e, 1, 1)];
    recordAnswers([a, b, c], [a, b]);
    recordAnswers([b], [b]);
    expect(stillWrong('w:')).toEqual([b, a]);
    recordAnswers([b], []);
    expect(stillWrong('w:')).toEqual([a]);
    expect(essayLine(a)?.line.en[0]).toBe(e.paras[0]!.lines[0]!.en[0]);
  });
});
