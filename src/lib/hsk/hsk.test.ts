import { describe, expect, it } from 'vitest';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import { DEFAULT_HSK_SETTINGS, localDay, progress, seedRows, today, unlockMore, type HskCard } from './plan';
import { buildCard, checkTyped, distractors, ratingFor } from './session';
import { makeBook, type HskWord } from './words';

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

  it('strips the grammar tag from the characters to type', () => {
    const de = h4.find((w) => w.tag === '助动词')!;
    expect(de.hz).toBe('得');
    expect(de.py).toBe('děi');
  });
});

describe('today', () => {
  const now = new Date('2026-12-06T10:00:00');
  it('seeds the first 100 HSK4 words, 20 due per day', () => {
    const rows = seedRows(book, now);
    expect(rows).toHaveLength(100);
    expect(rows[0]!.word_id).toBe('h4-0001');
    expect(rows[99]!.word_id).toBe('h4-0100');
    const t = today(book, rows as HskCard[], DEFAULT_HSK_SETTINGS, now);
    expect(t.due).toHaveLength(20);
    expect(t.nextNew[0]).toBe('h4-0101');
    expect(t.nextNew).toHaveLength(20);
  });

  it('counts only words started today against the daily goal; unlocking adds one more day', () => {
    const day = localDay(now);
    const cards = Array.from({ length: 20 }, (_, i) => card(`h4-02${String(i + 1).padStart(2, '0')}`, { learned_on: day, due_at: '2026-12-07T00:00:00.000Z' }));
    const t = today(book, cards, DEFAULT_HSK_SETTINGS, now);
    expect(t.newLeft).toBe(0);
    expect(t.nextNew).toEqual([]);
    const more = unlockMore(DEFAULT_HSK_SETTINGS, now);
    const t2 = today(book, cards, more, now);
    expect(t2.newLeft).toBe(20);
    expect(t2.nextNew[0]).toBe('h4-0001');
    // yesterday's unlock does not carry over
    expect(today(book, [], more, new Date('2026-12-07T10:00:00')).newAllowed).toBe(20);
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

describe('exercises', () => {
  it('builds a choice from look-alike words and a typed gap from the other example', () => {
    const w = h4.find((x) => x.hz === '安全')!;
    const c = buildCard(w, h4, 2);
    expect(c.choose!.options).toHaveLength(4);
    expect(c.choose!.options[c.choose!.answer]).toBe('安全');
    expect(c.choose!.before + '安全' + c.choose!.after).toBe(c.choose!.example.zh);
    expect(c.gap!.example).not.toBe(c.choose!.example);
    expect(distractors(w, h4, 1).some((d) => [...d].some((ch) => '安全'.includes(ch)))).toBe(true);
  });

  it('skips the sentence steps for words without examples', () => {
    const w = words.find((x) => x.id === 'h5-0001')!;
    const c = buildCard(w, words, 1);
    expect(c.choose).toBeNull();
    expect(c.gap).toBeNull();
  });

  it('checks characters exactly and explains the homophone slip', () => {
    expect(checkTyped('安全', ' 安全。').mark).toBe('right');
    expect(checkTyped('安全', 'anquan').note).toMatch(/chữ Hán/);
    expect(checkTyped('再见', '在见').note).toMatch(/Đúng âm/);
    expect(checkTyped('安全', '安静').mark).toBe('wrong');
  });

  it('rates by mistakes', () => {
    expect(ratingFor(['right', 'right', 'right', 'right'], 0)).toBe('good');
    expect(ratingFor(['right', 'right', 'right', 'right'], 4)).toBe('easy');
    expect(ratingFor(['right', 'wrong', 'right', 'right'], 2)).toBe('hard');
    expect(ratingFor(['wrong', 'wrong', 'right', 'right'], 2)).toBe('again');
  });
});

describe('afterBatch', () => {
  it('starts a new word and keeps the seed source of an old one', async () => {
    const { afterBatch } = await import('./plan');
    const now = new Date('2026-12-06T10:00:00');
    const fresh = afterBatch('h4-0201', undefined, 'good', { mode: 'sm2' }, now);
    expect(fresh).toMatchObject({ source: 'learn', learned_on: '2026-12-06', repetitions: 1, interval_days: 1 });
    const seeded = afterBatch('h4-0001', card('h4-0001', { source: 'seed', learned_on: '2026-12-01', repetitions: 2, interval_days: 3 }), 'again', { mode: 'sm2' }, now);
    expect(seeded).toMatchObject({ source: 'seed', learned_on: '2026-12-01', lapses: 1, repetitions: 0 });
  });
});

describe('listening homophones', () => {
  it('accepts another real word with the same tones only when listening', () => {
    expect(checkTyped('权利', '权力', (t) => t === '权力').mark).toBe('right');
    expect(checkTyped('再见', '在见', () => false).mark).toBe('wrong');
  });
});

describe('typing practice on the forgetting curve', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  const typed = (id: string, level: number, streak: number, hoursAgo: number) => ({ word_id: id, typing_level: level, typing_streak: streak, last_typed_at: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString() });

  it('estimates recall that fades with time and lasts longer after right answers in a row', async () => {
    const { retention } = await import('./typing');
    expect(retention(undefined, undefined, now)).toBe(0);
    const fresh = retention(typed('a', 1, 1, 1), undefined, now);
    const later = retention(typed('a', 1, 1, 48), undefined, now);
    const strong = retention(typed('a', 4, 5, 48), undefined, now);
    expect(fresh).toBeGreaterThan(0.9);
    expect(later).toBeLessThan(0.1);
    expect(strong).toBeGreaterThan(0.75);
    // a review on Hôm nay counts as practice; forgetting it in review shortens the memory
    const reviewed = { interval_days: 6, lapses: 0, last_reviewed_at: new Date(now.getTime() - 86_400_000).toISOString() };
    expect(retention(undefined, reviewed, now)).toBeCloseTo(Math.exp(-1 / 6), 5);
    expect(retention(undefined, { ...reviewed, lapses: 2 }, now)).toBeLessThan(retention(undefined, reviewed, now));
  });

  it('queues the 15 words most likely forgotten, in random order; strong words come back once they fade', async () => {
    const { buildQueue } = await import('./typing');
    const pool = h4.slice(0, 40);
    const state = new Map(pool.map((w, i) => [w.id, typed(w.id, 4, 6, i < 30 ? 1 : 24 * 60)]));
    // 30 words typed an hour ago at level 4 are remembered; 10 typed 60 days ago have faded
    const q = buildQueue(pool, state, { now, seed: 1 });
    expect(q.map((w) => w.id).sort()).toEqual(pool.slice(30).map((w) => w.id).sort());
    expect(q.map((w) => w.id)).not.toEqual(pool.slice(30).map((w) => w.id));
    expect(buildQueue(h4.slice(0, 40), new Map(), { now, seed: 2 })).toHaveLength(15);
    expect(buildQueue(pool, state, { ids: ['h4-0003', 'h4-0001'] }).map((w) => w.id)).toEqual(['h4-0003', 'h4-0001']);
  });

  it('moves the typing level and picks harder exercises as it rises', async () => {
    const { afterTyping, exerciseFor } = await import('./typing');
    expect(afterTyping(undefined, 'x', true).typing_level).toBe(1);
    expect(afterTyping({ word_id: 'x', typing_level: 2, typing_streak: 2, last_typed_at: null }, 'x', false)).toMatchObject({ typing_level: 1, typing_streak: 0 });
    expect(['listen', 'meaning', 'copy', 'cloze'].map((_, l) => exerciseFor(h4[1]!, l).mode)).toEqual(['listen', 'meaning', 'copy', 'cloze']);
  });
});
