import { describe, expect, it } from 'vitest';
import type { VocabWord } from '@/features/vocabulary/api';
import { buildReviewQueue, isNewCard } from '@/features/review/queue';
import { DEFAULT_HSK_SETTINGS, unlockMore } from '@/lib/hsk/plan';
import { schedule } from '@/lib/srs/sm2';
import { makeBook, seededIds, withTypes, type HskWord } from '@/lib/hsk/words';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import types from '../../../content/zh/pos.json';
import { learntWords, nextWords, planMove, seedNotebook, toNotebookRow, toNotebookRows, zhTerms, zhToday, type NotebookInsert, type OldCard, type OldInput } from './notebook';

const list = withTypes([...hsk4.words, ...hsk5.words, ...hsk6.words] as HskWord[], types as Record<string, string>);
const book = makeBook(list);
const now = new Date('2026-12-24T10:00:00');
const word = (id: string) => book.byId.get(id)!;

/** A row of the notebook as the database returns it. */
let n = 0;
const row = (r: Partial<NotebookInsert> & { term: string }, language: 'en' | 'zh' = 'zh') =>
  ({
    id: `w${++n}`,
    language,
    status: 'new',
    interval_days: 0,
    ease_factor: 2.5,
    repetitions: 0,
    lapses: 0,
    due_at: '2026-12-01T00:00:00.000Z',
    last_reviewed_at: null,
    created_at: '2026-12-01T00:00:00.000Z',
    typing_level: 0,
    typing_streak: 0,
    last_typed_at: null,
    review_input: '',
    review_correct: false,
    ...r,
  }) as unknown as VocabWord;

const card = (word_id: string, over: Partial<OldCard> = {}): OldCard => ({
  word_id,
  status: 'reviewing',
  interval_days: 6,
  ease_factor: 2.36,
  repetitions: 3,
  lapses: 1,
  due_at: '2026-12-26T03:00:00.000Z',
  learned_on: '2026-12-10',
  source: 'learn',
  last_reviewed_at: '2026-12-20T03:00:00.000Z',
  ...over,
});
const input = (word_id: string, over: Partial<OldInput> = {}): OldInput => ({ word_id, input: '', correct: false, typing_level: 0, typing_streak: 0, last_typed_at: null, ...over });

describe('a word of the list in the notebook', () => {
  it('keeps the level as topic, its type, pinyin, meaning and example sentences', () => {
    expect(toNotebookRow(word('h4-0001'))).toEqual({
      term: '爱情',
      meaning_vi: word('h4-0001').vi,
      topic: 'HSK4',
      part_of_speech: 'noun',
      reading: 'ài qíng',
      context_sentence: word('h4-0001').ex[0]!.zh,
      examples: [word('h4-0001').ex[1]!.zh],
    });
    expect(toNotebookRow(word('h5-0001'))).toMatchObject({ topic: 'HSK5', context_sentence: null, examples: [] });
  });

  it('fits the limits of the notebook table, for all 4,408 entries', () => {
    const POS = ['noun', 'verb', 'adj', 'adv', 'idiom', 'phrase', 'other'];
    for (const w of list) {
      const r = toNotebookRow(w);
      expect(r.term.length <= 100 && r.meaning_vi!.length <= 500 && r.examples.length <= 5 && (r.context_sentence?.length ?? 0) <= 1000 && POS.includes(r.part_of_speech!), w.id).toBe(true);
    }
  });

  it('is added in the order of the sheet', () => {
    const at = toNotebookRows([word('h4-0101'), word('h4-0102'), word('h4-0103')], now).map((r) => r.created_at!);
    expect([...at].sort()).toEqual(at);
    expect(new Set(at).size).toBe(3);
  });
});

describe('next words', () => {
  it('follow the sheet, skip what is in the notebook and take a word of two levels once', () => {
    expect(nextWords(book, new Set(), 3).map((w) => w.id)).toEqual(['h4-0001', 'h4-0002', 'h4-0003']);
    expect(nextWords(book, new Set([word('h4-0001').hz, word('h4-0003').hz]), 2).map((w) => w.id)).toEqual(['h4-0002', 'h4-0004']);
    const all = nextWords(book, new Set(), Infinity);
    expect(all).toHaveLength(book.idsOf.size);
    expect(new Set(all.map((w) => w.hz)).size).toBe(all.length);
  });
});

describe('learnt words', () => {
  it('are the answered ones, counted at every level that lists them', () => {
    const twice = [...book.idsOf].find(([, ids]) => ids.length === 2)!;
    const words = [row({ term: twice[0], repetitions: 1, last_reviewed_at: now.toISOString(), status: 'learning' }), row({ term: word('h4-0002').hz }), row({ term: '不在表里', repetitions: 2 }), row({ term: 'again', repetitions: 2 }, 'en')];
    expect(learntWords(book, words).map((w) => w.word_id)).toEqual(twice[1]);
  });
});

describe('today', () => {
  const settings = DEFAULT_HSK_SETTINGS;
  it('starts with 20 words of the first hundred to review and 20 new words after them', () => {
    const notebook = seedNotebook(seededIds(book).map(word), now).map((r) => row(r));
    expect(notebook).toHaveLength(100);
    expect(notebook.some(isNewCard)).toBe(false);
    const t = zhToday(book, notebook, new Set(), settings, now);
    expect(t).toMatchObject({ due: 20, newAllowed: 20, newDone: 0, newLeft: 20, reviewedToday: 0, listDone: false });
    expect(t.toAdd[0]!.id).toBe('h4-0101');
    expect(t.next).toEqual(t.toAdd.map((w) => w.hz));
    // the next day another 20
    expect(zhToday(book, notebook, new Set(), settings, new Date('2026-12-25T10:00:00')).due).toBe(40);
  });

  it('takes the words already waiting in the notebook first, then the next of the list', () => {
    const waiting = toNotebookRows([word('h4-0101'), word('h4-0102')], now).map((r) => row({ ...r, created_at: r.created_at! }));
    const own = row({ term: '我的词', created_at: '2026-12-02T00:00:00.000Z' });
    const t = zhToday(book, [...waiting, own], new Set(), { ...settings, daily_new: 5 }, now);
    expect(t.next).toEqual(['我的词', word('h4-0101').hz, word('h4-0102').hz, word('h4-0001').hz, word('h4-0002').hz]);
    expect(t.toAdd.map((w) => w.id)).toEqual(['h4-0001', 'h4-0002']);
    expect(t.newLeft).toBe(5);
  });

  it('is done after the daily goal; unlocking opens one more day of words', () => {
    const done = toNotebookRows(list.slice(0, 20), now).map((r) => row({ ...r, created_at: r.created_at!, repetitions: 1, interval_days: 1, last_reviewed_at: now.toISOString(), due_at: '2026-12-25T10:00:00.000Z' }));
    const today = new Set(done.map((w) => w.id));
    expect(zhToday(book, done, today, settings, now)).toMatchObject({ due: 0, newDone: 20, newLeft: 0, next: [], toAdd: [], reviewedToday: 20 });
    const more = zhToday(book, done, today, unlockMore(settings, now), now);
    expect(more).toMatchObject({ newAllowed: 40, newLeft: 20 });
    expect(more.next[0]).toBe(word('h4-0021').hz);
  });

  it('leaves English words out', () => {
    const t = zhToday(book, [row({ term: 'mitigate', repetitions: 2, last_reviewed_at: now.toISOString() }, 'en'), row({ term: 'novel' }, 'en')], new Set(), settings, now);
    expect(t).toMatchObject({ due: 0, reviewedToday: 0, newLeft: 20 });
  });
});

describe('moving the progress of the old word list', () => {
  const insert = (cards: OldCard[], inputs: OldInput[] = [], notebook: VocabWord[] = []) => planMove(book, cards, inputs, notebook, now);

  it('brings every learnt word over with its review dates, typing level and Check', () => {
    const plan = insert([card('h4-0120')], [input('h4-0120', { input: word('h4-0120').hz, correct: true, typing_level: 3, typing_streak: 2, last_typed_at: '2026-12-21T03:00:00.000Z' })]);
    expect(plan.update).toEqual([]);
    expect(plan.insert).toHaveLength(1);
    expect(plan.insert[0]).toMatchObject({
      term: word('h4-0120').hz,
      topic: 'HSK4',
      status: 'reviewing',
      interval_days: 6,
      ease_factor: 2.36,
      repetitions: 3,
      lapses: 1,
      due_at: '2026-12-26T03:00:00.000Z',
      last_reviewed_at: '2026-12-20T03:00:00.000Z',
      typing_level: 3,
      typing_streak: 2,
      last_typed_at: '2026-12-21T03:00:00.000Z',
      review_input: word('h4-0120').hz,
      review_correct: true,
    });
    expect(new Date(plan.insert[0]!.created_at!).toLocaleDateString('en-CA')).toBe('2026-12-10');
  });

  it('schedules a moved word exactly as the old page would have', () => {
    const c = card('h4-0120');
    const moved = row(insert([c]).insert[0]!);
    for (const r of ['again', 'hard', 'good', 'easy'] as const) expect(schedule(moved, r, { mode: 'sm2' }, now)).toEqual(schedule(c, r, { mode: 'sm2' }, now));
  });

  it('never turns the first hundred words into new words, answered or not', () => {
    const seeds = seededIds(book).map((id, i) => card(id, { source: 'seed', status: 'learning', interval_days: 0, ease_factor: 2.5, repetitions: 0, lapses: 0, learned_on: '2026-12-06', due_at: `2026-12-${10 + Math.floor(i / 20)}T00:00:00.000Z`, last_reviewed_at: null }));
    const moved = insert(seeds).insert.map((r) => row(r));
    expect(moved).toHaveLength(100);
    expect(moved.some(isNewCard)).toBe(false);
    // their first answer is a review: reviews from interval 0 are what counts as a new word of the day
    expect(moved.every((w) => Number(w.interval_days) > 0)).toBe(true);
    expect(schedule(moved[0]!, 'good', { mode: 'sm2' }, now)).toEqual(schedule(seeds[0]!, 'good', { mode: 'sm2' }, now));
    expect(buildReviewQueue(moved, { language: 'zh', newLimit: 20, newDoneToday: 0, now }).counts).toMatchObject({ due: 100, newAvailable: 0 });
  });

  it('keeps one row for a word listed at two levels: the one reviewed last', () => {
    const [hz, ids] = [...book.idsOf].find(([, x]) => x.length === 2)!;
    const plan = insert([card(ids[0]!, { last_reviewed_at: '2026-12-22T03:00:00.000Z', repetitions: 5 }), card(ids[1]!, { repetitions: 1 })]);
    expect(plan.insert.map((r) => [r.term, r.repetitions])).toEqual([[hz, 5]]);
  });

  it('can run again: nothing twice, nothing newer overwritten, later work on an old page still taken', () => {
    const cards = [card('h4-0120'), card('h4-0121')];
    const inputs = [input('h4-0120', { input: 'x', typing_level: 1, typing_streak: 1, last_typed_at: '2026-12-21T03:00:00.000Z' })];
    const notebook = insert(cards, inputs).insert.map((r) => row(r));
    const nothing = { insert: [], update: [], learntToday: new Map() };
    expect(insert(cards, inputs, notebook)).toEqual(nothing);

    // reviewed and typed in the new notebook since: the old rows stay out of it
    const newer = notebook.map((w) => ({ ...w, repetitions: 4, last_reviewed_at: '2026-12-24T01:00:00.000Z', typing_level: 2, last_typed_at: '2026-12-24T01:00:00.000Z' }));
    expect(insert(cards, inputs, newer)).toEqual(nothing);

    // answered on an old page that was still open
    const late = [card('h4-0120', { repetitions: 9, last_reviewed_at: '2026-12-24T02:00:00.000Z' })];
    const plan = insert(late, [], notebook);
    expect(plan.insert).toEqual([]);
    expect(plan.update).toEqual([{ id: notebook[0]!.id, patch: expect.objectContaining({ repetitions: 9, last_reviewed_at: '2026-12-24T02:00:00.000Z' }) }]);
  });

  it('adds progress to a Chinese word the learner had saved before, and leaves an English one alone', () => {
    const hz = word('h4-0120').hz;
    const mine = row({ term: hz, meaning_vi: 'nghĩa của tôi' });
    const plan = insert([card('h4-0120')], [], [mine, row({ term: hz }, 'en')]);
    expect(plan.insert).toEqual([]);
    expect(plan.update.map((u) => u.id)).toEqual([mine.id]);
    expect(plan.update[0]!.patch).not.toHaveProperty('meaning_vi');
  });

  it('still counts the words learnt earlier today as today\'s new words', () => {
    const today = { learned_on: '2026-12-24', repetitions: 1, interval_days: 1, ease_factor: 2.5, last_reviewed_at: '2026-12-24T01:00:00.000Z' };
    const plan = insert([card('h4-0121', today), card('h4-0122', { ...today, ease_factor: 2.35 }), card('h4-0123', { ...today, repetitions: 0, interval_days: 0.01, ease_factor: 2.3 }), card('h4-0001', { ...today, source: 'seed' }), card('h4-0120')]);
    expect([...plan.learntToday].map(([hz, r]) => [hz, r.rating, r.prev_interval_days])).toEqual([
      [word('h4-0121').hz, 'good', 0],
      [word('h4-0122').hz, 'hard', 0],
      [word('h4-0123').hz, 'again', 0],
    ]);
  });

  it('counts the same words as learnt as before', () => {
    const cards = ['h4-0001', 'h4-0120', 'h5-0003'].map((id) => card(id));
    const notebook = insert(cards).insert.map((r) => row(r));
    const ids = learntWords(book, notebook).map((w) => w.word_id);
    for (const c of cards) expect(ids).toContain(c.word_id);
    expect(zhTerms(notebook).size).toBe(3);
  });
});
