// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { normalise } from '@/lib/gapfill';
import { GRAMMAR_SEQUENCE, addDays } from '@/lib/roadmap/plan';
import { POINTS, SCENES, WAYS, answerOf, checkTyped, choose, isFinished, itemsOf, lessonDone, openDay, pointStates, readWays, recordFirst, sentenceOf, wayOf, wayStats, wrongPoints } from '.';

afterEach(() => localStorage.clear());

/** Answers a whole day; `wrong` = ids of the points to get wrong. */
function study(date: string, wrong: string[] = []) {
  const d = openDay(date);
  for (const i of itemsOf(d)) recordFirst(date, i.key, !wrong.includes(i.point.id));
  return d;
}

describe('content', () => {
  it('has three points for each of the 16 chapters, in the order of the path, each with sentences and at least one conversation', () => {
    expect([...new Set(POINTS.map((p) => p.topic))]).toEqual(GRAMMAR_SEQUENCE);
    expect(POINTS).toHaveLength(48);
    expect(new Set(POINTS.map((p) => p.id)).size).toBe(48);
    for (const p of POINTS) {
      expect(p.cards, p.id).toHaveLength(3);
      expect(p.errors, p.id).toHaveLength(3);
    }
  });
  it('never offers a wrong answer that is the same as the right one', () => {
    for (const p of POINTS) {
      for (const c of p.cards) {
        expect(normalise(c.wrong), sentenceOf(c)).not.toBe(normalise(c.answer));
        expect(checkTyped(c, sentenceOf(c))).toBe('right');
        expect(checkTyped(c, `${c.before}${c.wrong}${c.after}`), sentenceOf(c)).toBe('wrong');
        for (const a of c.also ?? []) expect(checkTyped(c, a), a).toBe('right');
      }
      for (const e of p.errors) for (const r of e.right) expect(normalise(r) === normalise(e.wrong) && r.replace(/\W/g, '') === e.wrong.replace(/\W/g, ''), e.wrong).toBe(false);
    }
  });
});

describe('conversations', () => {
  it('goes over every point, with long answers, a natural reply to a slip, and phrases to keep', () => {
    expect(new Set(SCENES.flatMap((x) => x.turns.map((t) => t.point)))).toEqual(new Set(POINTS.map((p) => p.id)));
    for (const x of SCENES) {
      expect(x.turns.length, x.id).toBeGreaterThanOrEqual(6);
      expect(new Set(x.turns.map((t) => t.point)).size, x.id).toBe(x.turns.length);
      expect(x.patterns.length, x.id).toBeGreaterThanOrEqual(4);
      for (const t of x.turns) {
        expect(answerOf(t).split(' ').length, answerOf(t)).toBeGreaterThanOrEqual(15);
        expect(normalise(t.right), t.right).not.toBe(normalise(t.wrong));
        expect(t.phrases.every((p) => p.length === 2 && p[0] && p[1]), t.right).toBe(true);
      }
    }
  });

  it('takes the one with the points still wrong, teaches nothing new by itself, and does not repeat before all were heard', () => {
    study('2026-12-31', ['nouns-articles/uncount']);
    expect(choose(readWays(), '2027-01-01').scene).toBe('market-dinner');
    const d = study('2027-01-01');
    expect(d.scene).toBe('market-dinner');
    expect(wrongPoints(readWays())).toEqual([]);
    expect(pointStates(readWays()).has('passive/be-v3')).toBe(false);
    const heard = [];
    for (let date = '2027-01-01'; heard.length < SCENES.length; date = addDays(date, 1)) if (wayOf(date) === 'chat') heard.push(study(date).scene);
    expect(new Set(heard).size).toBe(SCENES.length);
  });
});

describe('days', () => {
  it('changes the way every day, all three in turn', () => {
    expect(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07'].map(wayOf)).toEqual(['cards', 'errors', 'chat', 'cards', 'errors', 'chat', 'cards']);
    // the weekend only repeats what is wrong, so it has no conversation
    for (let d = '2027-01-02'; d < '2027-04-01'; d = addDays(d, 7)) expect([wayOf(d), wayOf(addDays(d, 1))]).toEqual(['cards', 'errors']);
  });

  it('starts with plurals and brings a wrong point back the next day in another way, until it is right', () => {
    const a = study('2026-12-30', ['nouns-articles/plural']);
    expect(a.points[0]).toBe('nouns-articles/plural');
    expect(wrongPoints(readWays()).map((x) => x.point.id)).toEqual(['nouns-articles/plural']);
    const b = study('2026-12-31');
    expect(b.points[0]).toBe('nouns-articles/plural');
    expect(b.way).not.toBe(a.way);
    expect(wrongPoints(readWays())).toEqual([]);
    expect(pointStates(readWays()).get('nouns-articles/plural')!.card.due > '2027-01-01').toBe(true);
  });

  it('opens nothing new while three points are wrong, and at the weekend only repeats what is wrong', () => {
    study('2026-12-30', POINTS.map((p) => p.id));
    study('2026-12-31', POINTS.map((p) => p.id));
    expect(wrongPoints(readWays()).length).toBeGreaterThanOrEqual(3);
    expect(choose(readWays(), '2027-01-04').fresh).toEqual([]);
    expect(choose(readWays(), '2027-01-02').points.length).toBeGreaterThan(0);
    localStorage.clear();
    study('2026-12-31');
    expect(choose(readWays(), '2027-01-02').points).toEqual([]);
    expect(lessonDone('2027-01-02', '2027-01-02')).toBe(true);
  });

  it('is done only when every sentence was answered, and keeps the first try', () => {
    const d = openDay('2026-12-30');
    expect(lessonDone('2026-12-30', '2026-12-30')).toBe(false);
    const key = itemsOf(d)[0]!.key;
    recordFirst('2026-12-30', key, false);
    recordFirst('2026-12-30', key, true);
    expect(readWays().days['2026-12-30']!.first[key]).toBe(false);
    for (const i of itemsOf(d)) recordFirst('2026-12-30', i.key, true);
    expect(isFinished(readWays().days['2026-12-30']!)).toBe(true);
    expect(lessonDone('2026-12-30', '2026-12-30')).toBe(true);
  });

  it('goes through all 48 points before the mock tests when most answers are right', () => {
    let date = '2026-12-30';
    while (pointStates(readWays()).size < 48 && date < '2027-04-15') {
      study(date);
      date = addDays(date, 1);
    }
    expect(date < '2027-04-01', date).toBe(true);
  });

  it('counts each way, and the later result for the way used the time before', () => {
    study('2026-12-30', ['nouns-articles/plural']);
    study('2026-12-31');
    const s = Object.fromEntries(wayStats(readWays()).map((w) => [w.id, w]));
    expect(WAYS.map((w) => s[w.id]!.days)).toEqual([1, 1, 0]);
    expect(s.cards!.right).toBeLessThan(s.cards!.total);
    expect(s.cards!.laterTotal).toBe(3);
    expect(s.cards!.laterRight).toBe(3);
  });
});

it('does not count another word choice as a grammar mistake', () => {
  const c = POINTS[0]!.cards[2]!;
  expect(checkTyped(c, 'There are two children at the park.')).toBe('close');
  expect(checkTyped(c, 'There are two child in the park.')).toBe('wrong');
  expect(checkTyped(c, 'children')).toBe('wrong');
});
