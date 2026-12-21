import { describe, expect, it } from 'vitest';
import { DAYS } from './plan';
import { partCount, partLabel, partSpans } from './parts';

describe('15-minute parts', () => {
  it('lays tasks end to end on parts of 15 minutes', () => {
    const tasks = [
      { id: 'a', minutes: 25 },
      { id: 'b', minutes: 10 },
      { id: 'c', minutes: 20 },
      { id: 'd', minutes: 35 },
      { id: 'r', minutes: 0 },
    ];
    const s = partSpans(tasks);
    expect(partLabel(s.get('a')!)).toBe('phần 1–2');
    expect(partLabel(s.get('b')!)).toBe('phần 2–3');
    expect(partLabel(s.get('c')!)).toBe('phần 3–4');
    expect(partLabel(s.get('d')!)).toBe('phần 4–6');
    expect(s.has('r')).toBe(false);
    expect(partCount(tasks)).toBe(6);
  });
  it('gives every task of the real plan at least one part, and none to rest days', () => {
    for (const d of DAYS) {
      const s = partSpans(d.tasks);
      for (const t of d.tasks) expect(s.has(t.id), `${d.date} ${t.kind}`).toBe(t.minutes > 0);
      expect(partCount(d.tasks)).toBe(Math.ceil(d.tasks.reduce((m, t) => m + t.minutes, 0) / 15));
    }
  });
});
