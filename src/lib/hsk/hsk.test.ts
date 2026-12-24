import { describe, expect, it } from 'vitest';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import types from '../../../content/zh/pos.json';
import { afterBatch, allowedToday, DEFAULT_HSK_SETTINGS, progress, unlockMore, type HskCard } from './plan';
import { ratingFor } from './session';
import { makeBook, withTypes, type HskWord } from './words';

const words = [...hsk4.words, ...hsk5.words, ...hsk6.words] as HskWord[];
const book = makeBook(words);
const h4 = words.filter((w) => w.id.startsWith('h4'));

const card = (word_id: string, over: Partial<HskCard> = {}): HskCard => ({
  word_id,
  status: 'learning',
  interval_days: 0,
  ease_factor: 2.5,
  repetitions: 0,
  lapses: 0,
  due_at: '2026-12-06T00:00:00.000Z',
  learned_on: '2026-12-06',
  source: 'learn',
  last_reviewed_at: null,
  ...over,
});

describe('HSK content', () => {
  it('has the sheet counts, in order, with unique ids', () => {
    expect(book.count).toEqual({ 4: 600, 5: 1295, 6: 2513 });
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length);
    expect(h4[0]!.hz).toBe('爱情');
    expect(h4[599]!.hz).toBe('座位');
  });

  it('gives every HSK4 word two examples that contain the word', () => {
    for (const w of h4) {
      expect(w.ex, w.hz).toHaveLength(2);
      for (const e of w.ex) {
        expect(e.zh, w.hz).toContain(w.hz);
        expect(e.vi.length).toBeGreaterThan(3);
        for (const n of e.notes ?? []) {
          expect(e.zh).toContain(n.w);
          expect(n.py && n.vi, n.w).toBeTruthy();
        }
      }
    }
  });

  it('gives every word one type the notebook knows', () => {
    const typed = withTypes(words, types as Record<string, string>);
    const POS = ['noun', 'verb', 'adj', 'adv', 'idiom', 'phrase', 'other'];
    expect(typed.filter((w) => !w.pos || !POS.includes(w.pos)).map((w) => w.hz)).toEqual([]);
    const listed = Object.entries(types as Record<string, string>).flatMap(([k, v]) => (k.startsWith('$') ? [] : v.split(' ')));
    expect(new Set(listed).size).toBe(listed.length);
    expect(listed).toHaveLength(book.idsOf.size);
    const of = (hz: string) => typed.find((w) => w.hz === hz)?.pos;
    expect([of('爱情'), of('安排'), of('安全'), of('按时')]).toEqual(['noun', 'verb', 'adj', 'adv']);
  });

  it('strips the grammar tag from the characters to type', () => {
    const de = h4.find((w) => w.tag === '助动词')!;
    expect(de.hz).toBe('得');
    expect(de.py).toBe('děi');
  });
});

describe('today', () => {
  const now = new Date('2026-12-06T10:00:00');
  it('unlocking adds one more day of new words, for that day only', () => {
    expect(allowedToday(DEFAULT_HSK_SETTINGS, now)).toBe(20);
    const more = unlockMore(DEFAULT_HSK_SETTINGS, now);
    expect(allowedToday(more, now)).toBe(40);
    expect(allowedToday(unlockMore(more, now), now)).toBe(60);
    expect(allowedToday(more, new Date('2026-12-07T10:00:00'))).toBe(20);
  });

  it('reports progress per level', () => {
    const p = progress(book, [card('h4-0001', { status: 'mastered' }), card('h5-0001')]);
    expect(p.map((x) => [x.level, x.started, x.mastered])).toEqual([
      [4, 1, 1],
      [5, 1, 0],
      [6, 0, 0],
    ]);
  });
});

describe('rating', () => {
  it('rates by mistakes', () => {
    expect(ratingFor(['right', 'right', 'right', 'right'], 0)).toBe('good');
    expect(ratingFor(['right', 'right', 'right', 'right'], 4)).toBe('easy');
    expect(ratingFor(['right', 'wrong', 'right', 'right'], 2)).toBe('hard');
    expect(ratingFor(['wrong', 'wrong', 'right', 'right'], 2)).toBe('again');
  });
});

describe('afterBatch', () => {
  it('starts a new word and keeps the seed source of an old one', () => {
    const now = new Date('2026-12-06T10:00:00');
    const fresh = afterBatch('h4-0201', undefined, 'good', { mode: 'sm2' }, now);
    expect(fresh).toMatchObject({ source: 'learn', learned_on: '2026-12-06', repetitions: 1, interval_days: 1 });
    const seeded = afterBatch('h4-0001', card('h4-0001', { source: 'seed', learned_on: '2026-12-01', repetitions: 2, interval_days: 3 }), 'again', { mode: 'sm2' }, now);
    expect(seeded).toMatchObject({ source: 'seed', learned_on: '2026-12-01', lapses: 1, repetitions: 0 });
  });
});
