import { beforeEach, describe, expect, it } from 'vitest';
import hsk4 from '../../../content/zh/hsk4.json';
import { addDays } from '@/lib/roadmap/plan';
import { mergeProgress } from '@/lib/sync/merge';
import type { Json } from '@/types/database';
import { arrangeToday, choose, insertAt, moreToday, openDay, PER_DAY, placesRight, pointsLearnt, readArrange, recordArrange, rightOrder, scramble } from './arrange';
import { pointById, pointOfSentence, POINTS, sentenceById, usable } from './grammar';

const upTo = (n: number) => new Set(hsk4.words.slice(0, n).map((w) => w.id));
const START = '2026-12-25';
beforeEach(() => localStorage.clear());

describe('the order of a sentence', () => {
  it('takes the written order and the other correct ones, never offering one ready-made', () => {
    for (const s of POINTS.flatMap((p) => p.sentences)) {
      expect(rightOrder(s, s.parts), s.id).toBe(true);
      for (let seed = 0; seed < 8; seed++) {
        const box = scramble(s, seed);
        expect(rightOrder(s, box), s.id).toBe(false);
        expect([...box].sort()).toEqual([...s.parts].sort());
      }
    }
    const s = sentenceById('trangngu-1')!;
    expect(rightOrder(s, ['明天', '我', '在图书馆', '等你'])).toBe(true);
    expect(rightOrder(s, ['我', '在图书馆', '等你', '明天'])).toBe(false);
  });

  it('marks the pieces in place by the closest correct order', () => {
    const s = sentenceById('trangngu-1')!;
    expect(placesRight(s, ['明天', '我', '等你', '在图书馆'])).toEqual([true, true, false, false]);
    expect(placesRight(s, [])).toEqual([]);
  });

  it('moves pieces', () => {
    expect(insertAt([], 2, 0)).toEqual([2]);
    expect(insertAt([0, 1, 2], 3, 1)).toEqual([0, 3, 1, 2]);
    expect(insertAt([0, 1, 2], 0, 3)).toEqual([1, 2, 0]);
    expect(insertAt([0, 1, 2], 2, 0)).toEqual([2, 0, 1]);
    expect(insertAt([0, 1, 2], 1, 2)).toEqual([0, 1, 2]);
  });
});

describe('a day', () => {
  it('starts with a point and 5 of its sentences, and stays the same', () => {
    const d = openDay(POINTS, upTo(100), START);
    expect(d.point).toBe(POINTS[0]!.id);
    expect(d.ids).toHaveLength(PER_DAY);
    expect(d.ids.every((id) => pointOfSentence(id).id === d.point)).toBe(true);
    expect(openDay(POINTS, upTo(600), START)).toEqual(d);
    expect(arrangeToday(START)).toEqual({ done: 0, total: 5, finished: false });
  });

  it('a day only opened does not use its point up', () => {
    openDay(POINTS, upTo(100), START);
    expect(openDay(POINTS, upTo(100), addDays(START, 1)).point).toBe(POINTS[0]!.id);
  });

  it('brings wrong sentences back the next day, with the next point', () => {
    const d = openDay(POINTS, upTo(100), START);
    d.ids.forEach((id, i) => recordArrange(id, i > 0, START));
    expect(arrangeToday(START).finished).toBe(true);
    recordArrange(d.ids[0]!, true, START);
    expect(readArrange().cards[d.ids[0]!]).toMatchObject({ box: 0, wrong: 1, due: addDays(START, 1) });
    const next = openDay(POINTS, upTo(100), addDays(START, 1));
    expect(next.point).toBe(POINTS[1]!.id);
    expect(next.ids).toHaveLength(PER_DAY);
    expect(next.ids.slice(0, 4).every((id) => pointOfSentence(id).id === next.point)).toBe(true);
    expect(next.ids[4]).toBe(d.ids[0]);
    expect(next.fresh).not.toContain(d.ids[0]);
  });

  it('only reviews when 3 wrong ones are waiting', () => {
    const d = openDay(POINTS, upTo(100), START);
    d.ids.forEach((id, i) => recordArrange(id, i > 2, START));
    const next = openDay(POINTS, upTo(100), addDays(START, 1));
    expect(next.point).toBeUndefined();
    expect([...next.ids.slice(0, 3)].sort()).toEqual(d.ids.slice(0, 3).sort());
    expect(next.ids).toHaveLength(PER_DAY);
  });

  it('gives 5 more without a new point', () => {
    const d = openDay(POINTS, upTo(100), START);
    d.ids.forEach((id) => recordArrange(id, true, START));
    const more = moreToday(POINTS, upTo(100), START);
    expect(more.point).toBe(d.point);
    // the point has only a few left: nothing is repeated on the same day
    expect(new Set(more.ids).size).toBe(more.ids.length);
    expect(more.ids.length).toBeGreaterThan(5);
    expect(arrangeToday(START).finished).toBe(true);
  });

  it('half a year of practice: 5 a day, no unlearnt word, every point taught once, everything met', () => {
    let known = 110;
    let k = 7;
    const taught: string[] = [];
    let last = '';
    let date = START;
    for (let i = 0; i < 180; i++, date = addDays(date, 1)) {
      const learnt = upTo(known);
      const d = openDay(POINTS, learnt, date);
      expect(d.ids, date).toHaveLength(PER_DAY);
      expect(new Set(d.ids).size).toBe(PER_DAY);
      expect(d.ids.every((id) => usable(sentenceById(id)!, learnt)), date).toBe(true);
      if (d.point) {
        taught.push(d.point);
        last = date;
        expect(d.ids.filter((id) => pointOfSentence(id).id === d.point).length, date).toBeGreaterThanOrEqual(3);
      }
      for (const id of d.ids) {
        k = (k * 1103515245 + 12345) & 0x7fffffff;
        recordArrange(id, k / 0x7fffffff < 0.8, date);
      }
      known = Math.min(600, known + 20);
    }
    expect(new Set(taught).size).toBe(taught.length);
    expect(taught).toHaveLength(POINTS.length);
    expect(last < addDays(START, 120), last).toBe(true);
    expect(pointsLearnt(readArrange()).size).toBe(POINTS.length);
    expect(Object.keys(readArrange().cards).length).toBeGreaterThan(300);
  });

  it('has nothing for a list with no open sentence', () => {
    expect(choose([], new Set(), readArrange(), START)).toEqual({ ids: [] });
    expect(pointById(undefined)).toBeUndefined();
  });

  it('a day only opened on another device does not replace the answers of this one', () => {
    const d = openDay(POINTS, upTo(100), START);
    const opened = structuredClone(readArrange()) as unknown as Json;
    recordArrange(d.ids[0]!, true, START);
    const mine = readArrange() as unknown as Json;
    expect(mergeProgress(mine, opened)).toEqual(mine);
    expect(mergeProgress(opened, mine)).toEqual(mine);
  });
});
