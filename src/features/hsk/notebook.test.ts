import { describe, expect, it } from 'vitest';
import type { VocabWord } from '@/features/vocabulary/api';
import { buildReviewQueue, isNewCard } from '@/features/review/queue';
import { DEFAULT_HSK_SETTINGS, unlockMore } from '@/lib/hsk/plan';
import { schedule } from '@/lib/srs/sm2';
import { book } from '@/lib/hsk/testing';
import oldJson from '../../../content/zh/old.json';
import { answeredWords, knownRows, learntWords, nextWords, planMove, toNotebookRow, toNotebookRows, zhTerms, zhToday, type NotebookInsert, type OldCard, type OldInput, type OldList } from './notebook';

const now = new Date('2026-12-24T10:00:00');
/** the n-th word of the road */
const word = (n: number) => book.all[n - 1]!;
/** the list the site had before HSK 3.0; its ids are those of the old progress */
const old = oldJson as unknown as OldList;
const oldTerm = (id: string) => old[id[1] as keyof OldList][Number(id.slice(3)) - 1]![0];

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

describe('a word of the road in the notebook', () => {
  it('keeps the level as topic, its type, pinyin, meaning and example sentences', () => {
    const w = book.byId.get(book.idOf.get('父母')!)!;
    expect(toNotebookRow(w)).toEqual({
      term: '父母',
      meaning_vi: 'bố mẹ',
      topic: 'HSK4',
      part_of_speech: 'noun',
      reading: 'fù mǔ',
      context_sentence: w.ex[0]!.zh,
      examples: [w.ex[1]!.zh],
    });
    expect(toNotebookRow(book.byId.get('h3-0001')!)).toMatchObject({ topic: 'HSK3' });
    const five = book.byId.get('h5-0001')!;
    expect(toNotebookRow(five)).toMatchObject({ topic: 'HSK5', context_sentence: five.ex[0]!.zh, examples: [five.ex[1]!.zh] });
  });

  it('fits the limits of the notebook table, for every word', () => {
    const POS = ['noun', 'verb', 'adj', 'adv', 'idiom', 'phrase', 'other'];
    for (const w of book.all) {
      const r = toNotebookRow(w);
      expect(r.term.length <= 100 && r.meaning_vi!.length <= 500 && r.examples.length <= 5 && (r.context_sentence?.length ?? 0) <= 1000 && POS.includes(r.part_of_speech!), w.id).toBe(true);
    }
  });

  it('is added in the order of the road', () => {
    const at = toNotebookRows([word(1), word(2), word(3)], now).map((r) => r.created_at!);
    expect([...at].sort()).toEqual(at);
    expect(new Set(at).size).toBe(3);
  });

  it('can also be one the learner knew before and wants to learn again', () => {
    const [w] = book.known[4];
    expect(knownRows([w!], 4)).toEqual([{ term: w!.hz, meaning_vi: w!.vi, reading: w!.py, topic: 'HSK4', part_of_speech: null, context_sentence: null, examples: [] }]);
  });
});

describe('next words', () => {
  it('follow the road and skip what is in the notebook', () => {
    expect(nextWords(book, new Set(), 3)).toEqual([word(1), word(2), word(3)]);
    expect(nextWords(book, new Set([word(1).hz, word(3).hz]), 2)).toEqual([word(2), word(4)]);
    expect(nextWords(book, new Set(), Infinity)).toEqual(book.all);
  });
});

describe('learnt words', () => {
  it('are the answered ones; words that are not on the road count in the notebook only', () => {
    const words = [
      row({ term: word(5).hz, repetitions: 1, last_reviewed_at: now.toISOString(), status: 'learning' }),
      row({ term: word(2).hz }),
      row({ term: '不在表里', repetitions: 2, lapses: 1 }),
      row({ term: 'again', repetitions: 2 }, 'en'),
    ];
    expect(learntWords(book, words).map((w) => w.word_id)).toEqual([word(5).id]);
    expect(answeredWords(words).map((w) => w.term)).toEqual([word(5).hz, '不在表里']);
  });
});

describe('today', () => {
  const settings = DEFAULT_HSK_SETTINGS;
  it('goes on with the road where the notebook is, whatever was learnt from the old list', () => {
    // the first 140 words of the old list, as learnt before the road changed
    const learnt = old['4'].slice(0, 140).map(([term]) => row({ term, repetitions: 3, interval_days: 6, status: 'reviewing', last_reviewed_at: '2026-12-20T03:00:00.000Z', due_at: '2026-12-26T03:00:00.000Z' }));
    const t = zhToday(book, learnt, new Set(), settings, now);
    expect(t).toMatchObject({ due: 0, newAllowed: 20, newDone: 0, newLeft: 20, reviewedToday: 0, listDone: false });
    // none of them is taught again
    expect(t.toAdd).toEqual(book.all.slice(0, 20));
    expect(t.next).toEqual(t.toAdd.map((w) => w.hz));
  });

  it('takes the words already waiting in the notebook first, then the next of the road', () => {
    const waiting = toNotebookRows([word(101), word(102)], now).map((r) => row({ ...r, created_at: r.created_at! }));
    const own = row({ term: '我的词', created_at: '2026-12-02T00:00:00.000Z' });
    const t = zhToday(book, [...waiting, own], new Set(), { ...settings, daily_new: 5 }, now);
    expect(t.next).toEqual(['我的词', word(101).hz, word(102).hz, word(1).hz, word(2).hz]);
    expect(t.toAdd).toEqual([word(1), word(2)]);
    expect(t.newLeft).toBe(5);
  });

  it('is done after the daily goal; unlocking opens one more day of words', () => {
    const done = toNotebookRows(book.all.slice(0, 20), now).map((r) => row({ ...r, created_at: r.created_at!, repetitions: 1, interval_days: 1, last_reviewed_at: now.toISOString(), due_at: '2026-12-25T10:00:00.000Z' }));
    const today = new Set(done.map((w) => w.id));
    expect(zhToday(book, done, today, settings, now)).toMatchObject({ due: 0, newDone: 20, newLeft: 0, next: [], toAdd: [], reviewedToday: 20 });
    const more = zhToday(book, done, today, unlockMore(settings, now), now);
    expect(more).toMatchObject({ newAllowed: 40, newLeft: 20 });
    expect(more.next[0]).toBe(word(21).hz);
  });

  it('leaves English words out', () => {
    const t = zhToday(book, [row({ term: 'mitigate', repetitions: 2, last_reviewed_at: now.toISOString() }, 'en'), row({ term: 'novel' }, 'en')], new Set(), settings, now);
    expect(t).toMatchObject({ due: 0, reviewedToday: 0, newLeft: 20 });
  });
});

describe('moving the progress of the old word list', () => {
  const insert = (cards: OldCard[], inputs: OldInput[] = [], notebook: VocabWord[] = []) => planMove(old, cards, inputs, notebook, now);

  it('brings every learnt word over with its review dates, typing level and Check', () => {
    const plan = insert([card('h4-0120')], [input('h4-0120', { input: oldTerm('h4-0120'), correct: true, typing_level: 3, typing_streak: 2, last_typed_at: '2026-12-21T03:00:00.000Z' })]);
    expect(plan.update).toEqual([]);
    expect(plan.insert).toHaveLength(1);
    expect(plan.insert[0]).toMatchObject({
      term: oldTerm('h4-0120'),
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
      review_input: oldTerm('h4-0120'),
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
    const seeds = old['4'].slice(0, 100).map((_, i) => card(`h4-${String(i + 1).padStart(4, '0')}`, { source: 'seed', status: 'learning', interval_days: 0, ease_factor: 2.5, repetitions: 0, lapses: 0, learned_on: '2026-12-06', due_at: `2026-12-${10 + Math.floor(i / 20)}T00:00:00.000Z`, last_reviewed_at: null }));
    const moved = insert(seeds).insert.map((r) => row(r));
    expect(moved).toHaveLength(100);
    expect(moved.some(isNewCard)).toBe(false);
    // their first answer is a review: reviews from interval 0 are what counts as a new word of the day
    expect(moved.every((w) => Number(w.interval_days) > 0)).toBe(true);
    expect(schedule(moved[0]!, 'good', { mode: 'sm2' }, now)).toEqual(schedule(seeds[0]!, 'good', { mode: 'sm2' }, now));
    expect(buildReviewQueue(moved, { language: 'zh', newLimit: 20, newDoneToday: 0, now }).counts).toMatchObject({ due: 100, newAvailable: 0 });
  });

  it('keeps one row for a word listed at two levels: the one reviewed last', () => {
    const in6 = new Map(old['6'].map(([hz], i) => [hz, `h6-${String(i + 1).padStart(4, '0')}`]));
    const at = old['5'].findIndex(([x]) => in6.has(x));
    const hz = old['5'][at]![0];
    const plan = insert([card(`h5-${String(at + 1).padStart(4, '0')}`, { last_reviewed_at: '2026-12-22T03:00:00.000Z', repetitions: 5 }), card(in6.get(hz)!, { repetitions: 1 })]);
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
    const hz = oldTerm('h4-0120');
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
      [oldTerm('h4-0121'), 'good', 0],
      [oldTerm('h4-0122'), 'hard', 0],
      [oldTerm('h4-0123'), 'again', 0],
    ]);
  });

  it('knows the old ids by the old list, not by the road', () => {
    const plan = insert(['h4-0001', 'h4-0120', 'h5-0003', 'h6-0001'].map((id) => card(id)));
    expect(plan.insert.map((r) => [r.term, r.topic])).toEqual([
      ['爱情', 'HSK4'],
      [oldTerm('h4-0120'), 'HSK4'],
      [oldTerm('h5-0003'), 'HSK5'],
      [oldTerm('h6-0001'), 'HSK6'],
    ]);
    expect(zhTerms(plan.insert.map((r) => row(r))).size).toBe(4);
  });
});
