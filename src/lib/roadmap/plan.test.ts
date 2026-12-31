import { describe, expect, it } from 'vitest';
import { TOPICS } from '@/lib/grammar/drills';
import { GUIDED_PROMPTS, GUIDED_TYPES } from '@/lib/writing/guided';
import { SKILLS } from '@/lib/ielts/skills';
import writingTasks from '../../../content/writing-tasks.json';
import { GRAMMAR_CHAPTERS } from '@/lib/path';
import { ALL_WORDS, CHAPTERS_FROM, DAYS, FRESH_START, GRAMMAR_SEQUENCE, LIGHT_FROM, LISTEN_FROM, LIGHT_WORDS_PER_DAY, NEW_WORDS, NEW_WORDS_PER_DAY, START, TARGET, WEEKS, addDays, daysBetween, wordsOf } from './plan';

describe('learning path', () => {
  it('covers every day from 14/11/2026 to 15/04/2027, in order', () => {
    expect(DAYS[0]!.date).toBe(START);
    expect(DAYS[DAYS.length - 1]!.date).toBe(TARGET);
    expect(DAYS).toHaveLength(daysBetween(START, TARGET) + 1);
    DAYS.forEach((d, i) => i && expect(d.date).toBe(addDays(DAYS[i - 1]!.date, 1)));
    expect(new Set(DAYS.flatMap((d) => d.tasks.map((t) => t.id))).size).toBe(DAYS.reduce((n, d) => n + d.tasks.length, 0));
  });

  it('starts each week on a Monday (after the two warm-up days)', () => {
    for (const w of WEEKS.slice(1)) expect(new Date(`${w.start}T00:00:00`).getDay(), w.start).toBe(1);
  });

  it('teaches every grammar topic of phase 1 exactly once, each one existing with a quiz', () => {
    expect(GRAMMAR_SEQUENCE).toHaveLength(16);
    expect(new Set(GRAMMAR_SEQUENCE).size).toBe(16);
    for (const id of GRAMMAR_SEQUENCE) {
      const t = TOPICS.find((x) => x.id === id);
      expect(t, id).toBeDefined();
      expect(t!.quiz?.length, id).toBe(6);
      // from 12/12 lessons are chapters passed by a test, not days of the calendar
      expect(GRAMMAR_CHAPTERS.filter((c) => c.topic === id), id).toHaveLength(1);
      expect(DAYS.filter((d) => d.date >= CHAPTERS_FROM).flatMap((d) => d.tasks).filter((x) => x.kind === 'grammar-learn' && x.topic === id), id).toHaveLength(0);
    }
  });

  it('schedules every word still to learn once, in the order of the sheet, and stops new words before the mock tests', () => {
    const ranges = DAYS.flatMap((d) => d.tasks).filter((t) => t.kind === 'vocab-new').map((t) => t.words!);
    expect(ranges[0]![0]).toBe(0);
    ranges.forEach((r, i) => i && expect(r[0]).toBe(ranges[i - 1]![1]));
    expect(ranges[ranges.length - 1]![1]).toBe(NEW_WORDS.length);
    const lastNew = DAYS.filter((d) => d.tasks.some((t) => t.kind === 'vocab-new')).pop()!;
    expect(lastNew.date < '2027-03-08').toBe(true);
    expect(NEW_WORDS.length).toBeGreaterThan(1000);
    expect(ALL_WORDS.every((w) => w.t && w.topic)).toBe(true);
    const first = DAYS.flatMap((d) => d.tasks).find((t) => t.kind === 'vocab-new')!;
    expect(wordsOf(first)).toHaveLength(15);
    const fresh = DAYS.filter((d) => d.date >= FRESH_START).flatMap((d) => d.tasks).filter((t) => t.kind === 'vocab-new');
    fresh.slice(0, -1).forEach((t) => expect(wordsOf(t), t.id).toHaveLength(t.id < LIGHT_FROM ? NEW_WORDS_PER_DAY : LIGHT_WORDS_PER_DAY));
    expect(lastNew.date < '2027-02-04').toBe(true); // before Tết
  });

  it('05/12 → 29/12: Mon–Fri only grammar, new words, word form and (from 07/12) the gap-fill sentences; weekends only review', () => {
    const kept = new Set(['translate-dialogue', 'grammar-learn', 'grammar-drill', 'grammar-mcq', 'vocab-new', 'wordform-week', 'gapfill', 'reading-short', 'rest']);
    for (const d of DAYS.filter((x) => x.date >= FRESH_START && x.date < LIGHT_FROM && !x.light && !(x.date >= '2026-12-06' && x.date <= '2026-12-19'))) {
      if (d.weekday === 0 || d.weekday === 6) {
        expect(d.tasks.map((t) => t.kind), d.date).toEqual(d.date < TARGET && d.date >= '2026-12-07' ? ['week-mistakes', 'gapfill'] : ['week-mistakes']);
        if (d.date < TARGET && d.date >= '2026-12-07') expect(d.tasks[1]!.gap?.review, d.date).toBe(true);
        continue;
      }
      for (const t of d.tasks) expect(kept.has(t.kind), t.id).toBe(true);
      if (d.date < TARGET) expect(d.tasks.map((t) => t.kind), d.date).toEqual(expect.arrayContaining(['grammar-mcq', 'gapfill']));
    }
    // no Writing essay, Speaking or exam-sprint tasks any more; the test day itself has no lessons
    const kinds = new Set(DAYS.flatMap((d) => d.tasks.map((t) => t.kind as string)));
    for (const k of ['writing-daily', 'speaking-daily', 'answer-daily', 'exam-writing', 'exam-speaking', 'exam-phrases', 'exam-mock', 'exam-tips']) expect(kinds.has(k), k).toBe(false);
    expect(DAYS.find((d) => d.date === '2026-12-07')!.tasks.find((t) => t.kind === 'gapfill')?.gap?.review).toBe(false);
    expect(DAYS.find((d) => d.date === '2026-12-12')!.tasks.find((t) => t.kind === 'gapfill')?.gap?.review).toBe(false);
    expect(DAYS.find((d) => d.date === '2026-12-19')!.tasks.map((t) => t.kind)).toEqual(['rest']);
  });

  it('from 30/12: card review, a short grammar lesson and (from 31/12) listening every day, at most one more task, 70 minutes at most', () => {
    const extra: Record<number, string | undefined> = { 2: 'gapfill', 3: 'wordform-week', 5: 'reading-part', 6: 'writing-step' };
    for (const d of DAYS.filter((x) => x.date >= LIGHT_FROM && x.date < TARGET && !x.light)) {
      const kinds = d.tasks.map((t) => t.kind as string);
      expect(kinds, d.date).toEqual(expect.arrayContaining(['vocab-review', 'grammar-ways']));
      expect(kinds.includes('listening'), d.date).toBe(d.date >= LISTEN_FROM);
      const more = kinds.filter((k) => !['vocab-review', 'vocab-new', 'grammar-ways', 'listening'].includes(k));
      expect(more.length, d.date).toBeLessThanOrEqual(1);
      if (more.length) expect(more[0], d.date).toBe(extra[d.weekday]);
      expect(d.tasks.reduce((m, t) => m + t.minutes, 0), d.date).toBeLessThanOrEqual(70);
    }
    expect(DAYS.at(-1)!.tasks.map((t) => t.kind)).toEqual(['rest']);
  });

  it('keeps Tết light: no new words and no grammar from 04/02 to 14/02/2027', () => {
    for (const d of DAYS.filter((x) => x.date >= '2027-02-04' && x.date <= '2027-02-14')) {
      expect(d.light, d.date).toBe(true);
      expect(d.tasks.map((t) => t.kind)).toEqual(['rest']);
    }
  });

  it('links only to pages and content that exist', () => {
    const guided = new Set(GUIDED_PROMPTS.map((p) => p.id));
    const frames = new Set(GUIDED_TYPES.map((t) => t.id));
    const skills = new Set(SKILLS.map((s) => s.id));
    const tasks = new Set((writingTasks as { tasks: { id: string }[] }).tasks.map((t) => t.id));
    for (const t of DAYS.flatMap((d) => d.tasks)) {
      if (!t.href) continue;
      const [path, query = ''] = t.href.split('?');
      const m = path!.match(/^\/writing\/guided\/frame\/(.+)$/);
      if (m) expect(frames.has(m[1]!), t.href).toBe(true);
      else if (path!.startsWith('/writing/guided/')) expect(guided.has(path!.slice('/writing/guided/'.length)), t.href).toBe(true);
      if (path!.startsWith('/writing/new/')) expect(tasks.has(path!.slice('/writing/new/'.length)), t.href).toBe(true);
      const skill = new URLSearchParams(query).get('skill');
      if (skill) expect(skills.has(skill), t.href).toBe(true);
      if (path!.startsWith('/grammar/')) expect(TOPICS.some((x) => x.id === path!.slice(9)), t.href).toBe(true);
    }
  });

  it('has no retest or mock test left after 05/12', () => {
    expect(DAYS.filter((d) => d.date >= FRESH_START && d.tasks.some((t) => t.kind === 'retest' || t.kind.startsWith('mock')))).toHaveLength(0);
  });

  it('07/12: 30 Reading band 8+ nouns on top of the day, the other 34 after the Economics topic', () => {
    const d = DAYS.find((x) => x.date === '2026-12-07')!;
    const v = d.tasks.filter((t) => t.kind === 'vocab-new');
    expect(v.map((t) => t.id)).toEqual(['2026-12-07:vocab-new', '2026-12-07:vocab-new-extra']);
    expect(wordsOf(v[0]!).every((w) => w.topic === 'Economics')).toBe(true);
    expect(wordsOf(v[1]!).map((w) => w.topic)).toEqual(Array(30).fill('Reading band 8+'));
    const band8 = NEW_WORDS.filter((w) => w.topic === 'Reading band 8+');
    expect(band8).toHaveLength(64);
    const lastEco = NEW_WORDS.map((w) => w.topic).lastIndexOf('Economics');
    expect(NEW_WORDS.slice(lastEco + 1, lastEco + 35).every((w) => w.topic === 'Reading band 8+')).toBe(true);
  });
});
