import { describe, expect, it } from 'vitest';
import { checkFrame, countWords, modelEssay, slotOf, TASK_RULES } from '@/lib/writing/guided';
import { EXAM_DAYS, EXAM_PROMPTS, EXAM_TASKS, EXAM_TYPES, daysLeft, examPrompt, examType } from '.';

describe('19/12 writing sprint', () => {
  it.each(EXAM_PROMPTS.map((p) => [p.id, p] as const))('%s fills the teacher frame and is long enough', (_id, p) => {
    const type = examType(p.type);
    expect(p.sentences.map((s) => s.slot)).toEqual(type.frame.map((s) => s.id));
    for (const s of p.sentences) {
      expect(s.en['6.5']).toMatch(/^[A-Z].*\.$/);
      expect(checkFrame(s.en['6.5'], slotOf(type, s.slot)!).filter((f) => !f.found || f.typo), s.en['6.5']).toEqual([]);
    }
    expect(countWords(modelEssay(p, '6.5'))).toBeGreaterThanOrEqual(TASK_RULES[type.task].words);
    expect(Boolean(p.chart)).toBe(type.task === 1);
    expect(p.prompt.length).toBeLessThanOrEqual(2000);
  });

  it('every template contains its own fixed phrases', () => {
    for (const t of EXAM_TYPES) for (const s of t.frame) expect(checkFrame(s.t, s).every((f) => f.found), s.t).toBe(true);
  });

  it('plans every day from 13/12 to the test with unique tasks that resolve', () => {
    expect(EXAM_DAYS.map((d) => d.date.slice(-2))).toEqual(['13', '14', '15', '16', '17', '18', '19']);
    expect(new Set(EXAM_TASKS.map((t) => t.id)).size).toBe(EXAM_TASKS.length);
    for (const t of EXAM_TASKS) {
      if (t.kind === 'translate' || t.kind === 'write') expect(examPrompt(t.prompt), t.id).toBeDefined();
      if (t.kind === 'frame') expect(examType(t.type), t.id).toBeDefined();
    }
    expect(daysLeft('2026-12-13')).toBe(6);
  });
});
