import { beforeEach, describe, expect, it } from 'vitest';
import { WRITING_WEEKS, gapItems } from '@/lib/roadmap/writing';
import { dueCards, dueCount, itemsFor, readCards, recordFirstTry } from './index';

const w = WRITING_WEEKS[0]!;
const key = gapItems(w)[0]!.key;

beforeEach(() => localStorage.clear());

describe('word form spaced repetition', () => {
  it('schedules only a sentence that was wrong on the first try, for the next day', () => {
    recordFirstTry(w.week, key, true, '2026-12-10');
    expect(Object.keys(readCards())).toEqual([]);
    recordFirstTry(w.week, key, false, '2026-12-10');
    expect(dueCount('2026-12-10')).toBe(0);
    expect(dueCards('2026-12-11').map((c) => c.key)).toEqual([key]);
  });

  it('moves a right review out to 2 days, and a wrong one back to the next day', () => {
    recordFirstTry(w.week, key, false, '2026-12-10');
    recordFirstTry(w.week, key, true, '2026-12-11');
    expect(Object.values(readCards())[0]!.due).toBe('2026-12-13');
    recordFirstTry(w.week, key, false, '2026-12-13');
    expect(Object.values(readCards())[0]!.due).toBe('2026-12-14');
  });

  it('counts one step a day and gives the sentence back as a practice item', () => {
    recordFirstTry(w.week, key, false, '2026-12-10');
    recordFirstTry(w.week, key, true, '2026-12-10');
    expect(Object.values(readCards())[0]!.box).toBe(0);
    const [item] = itemsFor(dueCards('2026-12-11'));
    expect(item!.prompt).toBe(gapItems(w)[0]!.prompt);
    expect(item!.key).toBe(`${w.week}|${key}`);
  });
});
