import { describe, expect, it } from 'vitest';
import syllabus from '../../../content/zh/syllabus.json';
import { afterBatch, allowedToday, DEFAULT_HSK_SETTINGS, progress, unlockMore, type HskCard } from './plan';
import { ratingFor } from './session';
import { book, FILES } from './testing';
import { LEVELS } from './words';

const exam = Object.entries(syllabus as Record<string, string>).flatMap(([l, list]) => (l.startsWith('$') ? [] : list.split(' ').map((w) => [w, Number(l)] as const)));
const levelIn = new Map(exam);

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

describe('the road', () => {
  it('covers the HSK 3.0 exam list up to HSK6: every word is either known before or taught once', () => {
    const count = Object.fromEntries(LEVELS.map((l) => [l, [book.known[l].length, book.all.filter((w) => w.id.startsWith(`h${l}`)).length]]));
    expect(count).toEqual({ 3: [858, 130], 4: [440, 550], 5: [99, 1480], 6: [17, 1760] });
    const words = [...LEVELS.flatMap((l) => book.known[l].map((w) => w.hz)), ...book.all.map((w) => w.hz)];
    expect(new Set(words).size).toBe(words.length);
    expect(words.filter((w) => (levelIn.get(w) ?? 9) > 6)).toEqual([]);
    // taught at the level the exam lists them (hsk3.json: HSK 1–3)
    expect(book.all.filter((w) => Math.max(3, levelIn.get(w.hz)!) !== Number(w.id[1])).map((w) => w.hz)).toEqual([]);
  });

  it('is cut into lessons of 10 words with a topic, and stages of about 11 lessons', () => {
    expect(book.lessons.map((l) => l.words.length).every((n) => n === 10)).toBe(true);
    expect(FILES.map((f) => f.lessons.length)).toEqual([13, 55, 148, 176]);
    expect(book.lessons.map((l) => l.n)).toEqual(book.lessons.map((_, i) => i + 1));
    expect(book.lessons.every((l) => l.topic.length > 1 && l.topic.length < 28)).toBe(true);
    expect(book.stages.map((s) => s.title).slice(0, 7)).toEqual(['HSK3', 'HSK4 · phần 1', 'HSK4 · phần 2', 'HSK4 · phần 3', 'HSK4 · phần 4', 'HSK4 · phần 5', 'HSK5 · phần 1']);
    expect(book.stages.flatMap((s) => s.lessons)).toEqual(book.lessons);
    expect(book.stages.every((s) => s.lessons.length >= 10 && s.lessons.length <= 17)).toBe(true);
  });

  it('numbers the words along the road, level by level', () => {
    expect(new Set(book.all.map((w) => w.id)).size).toBe(book.all.length);
    expect([...book.all.map((w) => w.id)].sort()).toEqual(book.all.map((w) => w.id));
    expect(book.idOf.get(book.all[130]!.hz)).toBe('h4-0001');
    expect(book.all[130]!.lesson).toBe(14);
  });

  it('gives every word up to HSK5 two examples that contain the word; HSK6 has none yet', () => {
    for (const w of book.all) {
      if (w.id > 'h6') {
        expect(w.ex, w.hz).toEqual([]);
        continue;
      }
      expect(w.ex, w.hz).toHaveLength(2);
      for (const e of w.ex) {
        expect(e.zh, w.hz).toContain(w.hz);
        expect(e.zh, w.hz).toMatch(/[。？！]$/);
        expect(e.vi.length, w.hz).toBeGreaterThan(3);
      }
    }
    const all = book.all.flatMap((w) => w.ex.map((e) => e.zh));
    expect(all.filter((zh, i) => all.indexOf(zh) !== i)).toEqual([]);
  });

  it('gives every word a pinyin syllable for each character, a meaning and a type the notebook knows', () => {
    const POS = ['noun', 'verb', 'adj', 'adv', 'idiom', 'phrase', 'other'];
    const syllables = (w: { hz: string; py: string }) => w.py.split(' ').length + (w.hz.length > 1 && w.hz.endsWith('儿') && /r$/.test(w.py) && !/ [eéěè]r$/.test(w.py) ? 1 : 0);
    expect(book.all.filter((w) => syllables(w) !== [...w.hz].length || !w.vi || !POS.includes(w.pos)).map((w) => `${w.hz} ${w.py}`)).toEqual([]);
    for (const l of LEVELS) expect(book.known[l].filter((w) => !w.py || !w.vi).map((w) => w.hz)).toEqual([]);
    expect(book.glosses.get('爱情')).toEqual({ py: 'ài qíng', vi: 'tình yêu' });
  });

  it('still translates the examples saved in the notebook from the list before HSK 3.0', () => {
    expect(book.examples.get('我很喜欢看关于爱情的电影。')?.vi).toBe('Tôi rất thích xem phim về tình yêu.');
    expect(book.examples.get(book.all[0]!.ex[1]!.zh)?.vi).toBe(book.all[0]!.ex[1]!.vi);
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

  it('reports progress per level, with the words known before', () => {
    const p = progress(book, [card('h3-0001', { status: 'mastered' }), card('h4-0001'), card('h4-0002')]);
    expect(p).toEqual([
      { level: 3, total: 988, known: 858, started: 1, mastered: 1 },
      { level: 4, total: 990, known: 440, started: 2, mastered: 0 },
      { level: 5, total: 1579, known: 99, started: 0, mastered: 0 },
      { level: 6, total: 1777, known: 17, started: 0, mastered: 0 },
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
