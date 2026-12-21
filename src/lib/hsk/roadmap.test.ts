import { describe, expect, it } from 'vitest';
import hsk4 from '../../../content/zh/hsk4.json';
import { dayDone, DAILY_NEW, hsk4Road, PART_MINUTES } from './roadmap';
import { makeBook, SEEDED, type HskWord } from './words';

const book = makeBook((hsk4 as { words: HskWord[] }).words);

describe('HSK4 road', () => {
  const road = hsk4Road(book);
  it('covers every HSK4 word after the first hundred exactly once, 20 a day', () => {
    const ids = road.flatMap((d) => d.parts.flatMap((p) => p.words));
    expect(ids).toHaveLength(book.count[4] - SEEDED);
    expect(new Set(ids).size).toBe(ids.length);
    expect(road[0]!.from).toBe(SEEDED + 1);
    expect(road.at(-1)!.to).toBe(book.count[4]);
    for (const d of road.slice(0, -1)) expect(d.to - d.from + 1).toBe(DAILY_NEW);
  });
  it('has review, new words and grammar in four 15-minute parts a day', () => {
    expect(PART_MINUTES).toBe(15);
    expect(road[0]!.parts.map((p) => p.id)).toEqual(['review', 'new1', 'new2', 'grammar']);
    expect(road.every((d) => d.parts.length >= 3 && d.parts.length <= 4)).toBe(true);
  });
  it('marks a day done only when all its words are started', () => {
    const d = road[0]!;
    const all = new Set(d.parts.flatMap((p) => p.words));
    expect(dayDone(d, all)).toBe(true);
    all.delete([...all][0]!);
    expect(dayDone(d, all)).toBe(false);
  });
});
