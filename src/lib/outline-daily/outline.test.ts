import { describe, expect, it } from 'vitest';
import { checkWrite } from '@/lib/practice/items';
import { saveRun } from '@/lib/practice/retry';
import { DAYS } from '@/lib/roadmap/plan';
import { weekMistakeItems, weekdaysBefore } from '@/lib/week-review';
import { OUTLINES, firstLetters, outlineById, outlineItems, outlineRunKey } from '.';

describe('Khung bài Writing', () => {
  it('has 30 frames of 5 sentences in the class order, each answer accepted by the checker', () => {
    expect(OUTLINES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(OUTLINES.map((s) => s.id)).size).toBe(OUTLINES.length);
    for (const s of OUTLINES) {
      expect(s.lines.map((l) => l.role), s.id).toEqual(['thesis', 'b1-mi', 'b1-ex', 'b2-mi', 'b2-ex']);
      expect(s.lines[0]!.en[0]!.startsWith('While '), s.id).toBe(true);
      expect(s.lines[1]!.en[0]!.startsWith('Firstly, '), s.id).toBe(true);
      for (const it of outlineItems(s)) expect(checkWrite(it, it.en[0]!, false).verdict, it.en[0]).toBe('correct');
    }
  });

  it('shows the first letter of every word, keeping punctuation', () => {
    expect(firstLetters('For example, they can spend less money on rent.')).toBe('F__ e______, t___ c__ s____ l___ m____ o_ r___.');
    expect(firstLetters("I can't go.")).toBe("I c__'_ g_.");
  });

  it('is on every Monday–Friday from 05/12 and never on weekends, in the order of the sets', () => {
    const tasks = DAYS.flatMap((d) => d.tasks.filter((t) => t.kind === 'writing-outline').map((t) => ({ d, t })));
    expect(tasks.length).toBeGreaterThan(80);
    for (const { d, t } of tasks) {
      expect([0, 6]).not.toContain(d.weekday);
      expect(outlineById(t.outline!), t.id).toBeDefined();
    }
    expect(tasks.slice(0, OUTLINES.length).map(({ t }) => t.outline)).toEqual(OUTLINES.map((s) => s.id));
  });
});

describe('Xem lại lỗi sai trong tuần', () => {
  it('gathers the wrong first tries of Monday–Friday, without the ones redone right', () => {
    expect(weekdaysBefore('2026-12-12')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    expect(weekdaysBefore('2026-12-13')).toEqual(weekdaysBefore('2026-12-12'));
    const set = OUTLINES[0]!;
    const keys = outlineItems(set).map((i) => i.key);
    saveRun(outlineRunKey('2026-12-08'), { first: { [keys[0]!]: true, [keys[1]!]: false, [keys[2]!]: false }, fixed: [keys[2]!] });
    saveRun(outlineRunKey('2026-12-14'), { first: { [keys[3]!]: false }, fixed: [] });
    const items = weekMistakeItems('2026-12-12');
    expect(items.map((i) => i.key)).toEqual([keys[1]]);
    expect(items[0]!.graded).toBe(false);
  });
});
