import { beforeEach, describe, expect, it } from 'vitest';
import { checkWrite } from '@/lib/practice/items';
import { savePractice } from '@/lib/practice/results';
import { saveRun } from '@/lib/practice/retry';
import { DAYS } from '@/lib/roadmap/plan';
import { weekMistakeItems, weekdaysBefore } from '@/lib/week-review';
import { ESSAYS, LEVELS, award, essayFor, essayItems, hintFor, levelForWeek, levelOf, nextLevel, partParas, rankOf, scoreAward, writingRunKey, writingTaskId } from '.';

beforeEach(() => localStorage.clear());

describe('essays', () => {
  it('has Task 1 and Task 2 essays at band 5.5 and 6.5, every model answer accepted by the checker', () => {
    for (const band of ['5.5', '6.5'] as const) for (const task of [1, 2] as const) expect(ESSAYS.filter((e) => e.band === band && e.task === task).length, `${band}/${task}`).toBeGreaterThanOrEqual(4);
    expect(new Set(ESSAYS.map((e) => e.id)).size).toBe(ESSAYS.length);
    for (const e of ESSAYS) {
      expect(partParas(e, 0).length, e.id).toBeGreaterThan(0);
      expect(partParas(e, 1).length, e.id).toBeGreaterThan(0);
      if (e.task === 2) expect(e.paras.map((p) => p.label), e.id).toEqual(['Intro', 'Body 1', 'Body 2', 'Conclusion']);
      else expect(e.figure, e.id).toBeDefined();
      for (const it of essayItems(e, e.paras, 'full')) expect(checkWrite(it, it.en[0]!, false).verdict, it.en[0]).toBe('correct');
    }
  });

  it('gives fewer hints at higher levels', () => {
    const s = 'For example, they can spend less money on rent.';
    expect(hintFor(s, 'full')).toBe('F__ e______, t___ c__ s____ l___ m____ o_ r___.');
    expect(hintFor(s, 'initials')).toBe('F… e…, t… c… s… l… m… o… r….');
    expect(hintFor(s, 'none')).toBe('');
    expect(LEVELS.map((l) => l.band)).toEqual(['5.5', '5.5', '6.5', '6.5', '6.5']);
  });
});

describe('levels', () => {
  it('goes up at ≥ 80 % over ≥ 3 days, down below 50 %, otherwise stays', () => {
    expect(nextLevel(1, { rate: 0.85, days: 3 })).toBe(2);
    expect(nextLevel(1, { rate: 0.9, days: 2 })).toBe(1);
    expect(nextLevel(3, { rate: 0.4, days: 4 })).toBe(2);
    expect(nextLevel(1, { rate: 0.2, days: 4 })).toBe(1);
    expect(nextLevel(5, { rate: 1, days: 5 })).toBe(5);
    expect(nextLevel(2, { rate: 0, days: 0 })).toBe(2);
  });

  it('starts at level 1 and moves up the week after a good week, fixed for the whole week', () => {
    expect(levelForWeek('2026-12-07', '2026-12-07')).toBe(1);
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10']) savePractice(writingTaskId(d), 9, 10);
    expect(levelForWeek('2026-12-14', '2026-12-14')).toBe(2);
    savePractice(writingTaskId('2026-12-11'), 0, 10);
    expect(levelForWeek('2026-12-14', '2026-12-15')).toBe(2);
  });

  it('keeps the same essay for both days of a pair and alternates Task 2 / Task 1', () => {
    const a = essayFor(0, levelOf(1));
    expect(a.task).toBe(2);
    expect(essayFor(0, levelOf(4)).id).toBe(a.id);
    expect(essayFor(1, levelOf(1)).task).toBe(1);
    expect(essayFor(2, levelOf(3)).band).toBe('6.5');
  });
});

describe('on the path', () => {
  it('is one half of an essay on every weekday after the exam sprint (from 21/12), two days per essay, Task 2 and Task 1 alternating', () => {
    const tasks = DAYS.flatMap((d) => d.tasks.filter((t) => t.kind === 'writing-daily').map((t) => ({ d, t })));
    expect(tasks[0]!.d.date).toBe('2026-12-21');
    expect(tasks.length).toBeGreaterThan(70);
    tasks.forEach(({ d, t }, i) => {
      expect([0, 6]).not.toContain(d.weekday);
      expect(t.essay).toEqual({ k: Math.floor(i / 2), part: i % 2, task: Math.floor(i / 2) % 2 === 0 ? 2 : 1 });
    });
  });

  it('weekend review brings back the wrong Writing sentences of the week', () => {
    const e = ESSAYS[0]!;
    const keys = essayItems(e, e.paras, 'full').map((i) => i.key);
    saveRun(writingRunKey('2026-12-08'), { first: { [keys[0]!]: true, [keys[1]!]: false, [keys[2]!]: false }, fixed: [keys[2]!] });
    expect(weekdaysBefore('2026-12-13')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    const items = weekMistakeItems('2026-12-12');
    expect(items.map((i) => i.key)).toEqual([keys[1]]);
    expect(items[0]!.graded).toBe(false);
  });
});

describe('points', () => {
  it('rewards right sentences, a finished day, a perfect day and a streak, once per exercise', () => {
    const a = scoreAward(7, 7, levelOf(1), 3);
    expect(a).toEqual({ sentences: 70, done: 20, perfect: 30, streak: 10, total: 130 });
    expect(scoreAward(4, 8, levelOf(3), 1).total).toBe(4 * 15 + 20);
    expect(award('x', a)).toBe(130);
    expect(award('x', a)).toBe(0);
    expect(rankOf(0).name).toBe('Tập sự');
    expect(rankOf(900).name).toBe('Bạc');
  });
});
