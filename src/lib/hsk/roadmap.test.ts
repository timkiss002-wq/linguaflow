import { describe, expect, it } from 'vitest';
import { dayDone, DAILY_NEW, PART_MINUTES, roadOf } from './roadmap';
import { book } from './testing';

describe('the road to HSK6, day by day', () => {
  const road = roadOf(book);
  it('teaches every word exactly once, two lessons (20 words) a day', () => {
    const ids = road.flatMap((d) => d.parts.flatMap((p) => p.words));
    expect(ids).toEqual(book.all.map((w) => w.id));
    expect(road).toHaveLength(196);
    expect(road.filter((d) => d.level < 5)).toHaveLength(34);
    expect(road.filter((d) => d.level === 6)).toHaveLength(88);
    for (const d of road) expect(d.parts.flatMap((p) => p.words)).toHaveLength(DAILY_NEW);
  });
  it('has review, two lessons and grammar in four 15-minute parts a day', () => {
    expect(PART_MINUTES).toBe(15);
    expect(road.every((d) => d.parts.map((p) => p.id).join() === 'review,new1,new2,grammar')).toBe(true);
    expect(road[0]!.parts[1]!.title).toBe(`Bài 1: ${book.lessons[0]!.topic}`);
  });
  it('marks a day done only when all its words are started', () => {
    const d = road[0]!;
    const all = new Set(d.parts.flatMap((p) => p.words));
    expect(dayDone(d, all)).toBe(true);
    all.delete([...all][0]!);
    expect(dayDone(d, all)).toBe(false);
  });
});
