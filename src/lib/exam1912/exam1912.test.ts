import { describe, expect, it } from 'vitest';
import { checkFrame, countWords, modelEssay, slotOf, TASK_RULES } from '@/lib/writing/guided';
import { EXAM_PROMPTS, EXAM_TASKS, EXAM_TYPES, TASK1_ESSAYS, TASK2_ESSAYS, examPrompt, examType } from '.';

describe('writing review', () => {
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

  it('groups the seven essays with unique steps that resolve, translation first', () => {
    const essays = [...TASK2_ESSAYS, ...TASK1_ESSAYS];
    expect(essays.map((e) => e.prompt).sort()).toEqual(EXAM_PROMPTS.map((p) => p.id).sort());
    for (const e of essays) {
      expect(e.steps[0]!.kind).toBe('translate');
      for (const s of e.steps) expect('prompt' in s && s.prompt, s.id).toBe(e.prompt);
    }
    for (const e of TASK2_ESSAYS) expect(examType(examPrompt(e.prompt).type).task).toBe(2);
    for (const e of TASK1_ESSAYS) expect(examType(examPrompt(e.prompt).type).task).toBe(1);
    expect(new Set(EXAM_TASKS.map((t) => t.id)).size).toBe(EXAM_TASKS.length);
    for (const t of EXAM_TASKS) if (t.kind === 'frame') expect(examType(t.type), t.id).toBeDefined();
  });

  it('keeps the task ids that saved progress and drafts were stored under', () => {
    expect(EXAM_TASKS.map((t) => t.id).sort()).toEqual(
      ['d13-frame', 'd13-read', 'd14-a-tr', 'd14-a-wr', 'd14-map-tr', 'd15-b-tr', 'd15-b-wr', 'd15-map-wr', 'd15-pro-tr', 'd16-c-tr', 'd16-c-wr', 'd16-line-tr', 'd16-pro-wr', 'd17-d-tr', 'd17-d-wr', 'd17-line-wr', 'd18-a-wr', 'd18-map-wr'],
    );
  });
});
