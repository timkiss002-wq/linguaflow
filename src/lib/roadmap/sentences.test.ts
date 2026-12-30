import { savePractice } from '@/lib/practice/results';
import { describe, expect, it } from 'vitest';
import { ACTIVE_PER_DAY, ACTIVE_TOPICS, DAYS, LIGHT_FROM, activeWordsOf } from './plan';
import { backlog, dayLock, dayStatus, isDone, lessonsOf, nextOpenDay, tasksOf, type Context } from './progress';
import { checkSentences, usesPhrase } from './sentences';

describe('active vocabulary on the path', () => {
  const tasks = DAYS.flatMap((d) => d.tasks.filter((t) => t.kind === 'vocab-active').map((t) => ({ d, t })));

  it('gives 5 collocations of the week topic on Monday–Saturday, never repeating one', () => {
    expect(tasks.length).toBeGreaterThan(10);
    const seen = new Set<string>();
    for (const { d, t } of tasks) {
      expect(d.weekday, d.date).not.toBe(0);
      expect(d.light, d.date).toBeFalsy();
      expect(activeWordsOf(t)).toHaveLength(ACTIVE_PER_DAY);
      expect(ACTIVE_TOPICS.find((x) => x.id === t.active!.topic)!.week).toBe(d.week);
      expect(t.active!.prompt.length).toBeGreaterThan(30);
      for (const w of activeWordsOf(t)) {
        expect(seen.has(`${t.active!.topic}:${w.t}`)).toBe(false);
        seen.add(`${t.active!.topic}:${w.t}`);
      }
    }
  });

  it('has every collocation with a meaning and an example that uses it', () => {
    for (const topic of ACTIVE_TOPICS) for (const w of topic.words) expect(usesPhrase(w.ex, w.t), `${topic.id}: ${w.t} / ${w.ex}`).toBe(true);
  });
});

describe('usesPhrase', () => {
  it('accepts inflected and irregular forms, in one sentence', () => {
    expect(usesPhrase('The number of visitors rose sharply.', 'rise sharply')).toBe(true);
    expect(usesPhrase('Factories made up half of the area.', 'make up')).toBe(true);
    expect(usesPhrase('Governments are imposing stricter regulations on firms.', 'impose strict regulations on')).toBe(true);
    expect(usesPhrase('It doubled in ten years.', 'double / triple')).toBe(true);
    expect(usesPhrase('Prices rose. It was sharp.', 'rise sharply')).toBe(false);
    expect(usesPhrase('We should protect forests.', 'protect endangered species')).toBe(false);
  });

  it('passes only with 3–5 sentences and all phrases used (or ticked by hand)', () => {
    const phrases = ['tackle climate change', 'renewable energy sources'];
    const two = 'We must tackle climate change. Renewable energy sources are cheap.';
    expect(checkSentences(two, phrases).passed).toBe(false);
    const three = `${two} I agree.`;
    expect(checkSentences(three, phrases).passed).toBe(true);
    expect(checkSentences('A b. C d. E f.', phrases, phrases).passed).toBe(true);
    expect(checkSentences('A. B. C. D. E. F.', phrases, phrases).passed).toBe(false);
  });
});

describe('linear unlock instead of a calendar lock', () => {
  const ctx: Context = { notebook: () => ({ inNotebook: true, practised: true }), p3Days: new Set() };
  const today = '2027-01-05';
  const day = (date: string) => DAYS.find((d) => d.date === date)!;
  const none: Context = { notebook: () => ({ inNotebook: false, practised: false }), p3Days: new Set() };

  it('keeps tomorrow closed until the words of today are learned, then opens it', () => {
    expect(dayLock(day(today), none, today)).toBeUndefined();
    expect(dayLock(day('2027-01-06'), none, today)).toBeDefined();
    const before = DAYS.filter((d) => d.date >= LIGHT_FROM && d.date <= today);
    for (const t of before.flatMap(lessonsOf)) if (t.kind === 'wordform-week') savePractice(t.id, 10, 10);
    expect(lessonsOf(day(today)).every((t) => isDone(t, ctx))).toBe(true);
    expect(dayLock(day('2027-01-06'), ctx, today)).toBeUndefined();
    expect(nextOpenDay(ctx, today)?.date).toBe('2027-01-06');
    expect(dayLock(day('2027-01-07'), ctx, today)).toBeDefined();
  });

  it('never opens a future day while something of a past day is owed', () => {
    expect(dayLock(day('2027-01-08'), none, '2027-01-07')).toBeDefined();
    expect(nextOpenDay(none, '2027-01-07')).toBeUndefined();
  });

  it('opens nothing ahead on Saturday and Sunday', () => {
    expect(dayLock(day('2027-01-04'), ctx, '2027-01-02')).toMatch(/Cuối tuần/);
    expect(dayLock(day('2027-01-04'), ctx, '2027-01-03')).toMatch(/Cuối tuần/);
    expect(lessonsOf(day('2027-01-02'))).toHaveLength(0);
  });

  it('opens every day before the test on 19/12 early, even on a weekend and with today unfinished', () => {
    const empty: Context = { notebook: () => ({ inNotebook: false, practised: false }), p3Days: new Set() };
    expect(dayLock(day('2026-12-06'), empty, '2026-12-05')).toBeUndefined();
    expect(dayLock(day('2026-12-15'), empty, '2026-12-07')).toBeUndefined();
    expect(dayLock(day('2026-12-18'), empty, '2026-12-05')).toBeUndefined();
  });

  it('owes nothing from before the lighter plan of 30/12, and keeps the words of those days', () => {
    expect(backlog(none, LIGHT_FROM)).toHaveLength(0);
    expect(tasksOf(day('2026-12-22'), none).map((t) => t.kind)).toEqual(['vocab-new']);
    expect(dayStatus(day('2026-12-22'), none, today).state).toBe('empty');
    // a missed grammar lesson, gap-fill, Reading or Writing step is not owed either: only words and word forms are
    expect(new Set(backlog(none, '2027-01-20').map(({ task }) => task.kind))).toEqual(new Set(['vocab-new', 'wordform-week']));
  });
});
