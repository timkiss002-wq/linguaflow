import { buildReviewQueue, isNewCard } from '@/features/review/queue';
import type { VocabWord } from '@/features/vocabulary/api';
import { allowedToday, localDay, type HskCard, type HskSettings, type LearntWord } from '@/lib/hsk/plan';
import { levelOf, seededIds, type HskBook, type HskWord } from '@/lib/hsk/words';
import { SRS } from '@/lib/srs/config';
import type { VocabRow } from '@/lib/vocab/csv';
import type { TablesInsert } from '@/types/database';

/**
 * The HSK list (content/zh) and the learner's Chinese notebook. The notebook is the same table as the English one
 * (`vocabulary`, language zh): the words taken from the list plus any word the learner added, with all their progress.
 * Everything on the Chinese site that needs to know "which words are learnt" reads it from there. Pure functions.
 */

/** A word of the list as a row of the notebook: its level is the topic, its first example the context sentence. */
export const toNotebookRow = (w: HskWord): Omit<VocabRow, 'created_at'> => ({
  term: w.hz,
  meaning_vi: w.vi,
  topic: `HSK${levelOf(w.id)}`,
  part_of_speech: w.pos ?? null,
  reading: w.py,
  context_sentence: w.ex[0]?.zh ?? null,
  examples: w.ex.slice(1, 6).map((e) => e.zh),
});

/** Rows added together, a millisecond apart: "newest first" and "oldest new word first" then follow the list. */
export const toNotebookRows = (words: HskWord[], now = new Date()) => words.map((w, i) => ({ ...toNotebookRow(w), created_at: new Date(now.getTime() + i).toISOString() }));

export const zhTerms = (words: VocabWord[]) => new Set(words.filter((w) => w.language === 'zh').map((w) => w.term.trim()));

/** The next words of the list that are not in the notebook yet, in the sheet's order. */
export function nextWords(book: HskBook, have: Set<string>, n: number): HskWord[] {
  const out: HskWord[] = [];
  const seen = new Set(have);
  for (const w of book.all) {
    if (out.length >= n) break;
    if (seen.has(w.hz)) continue;
    seen.add(w.hz);
    out.push(w);
  }
  return out;
}

/** Progress on the list: a word counts as learnt once it has been answered in review, not when it is only added. */
export function learntWords(book: HskBook, words: VocabWord[]): LearntWord[] {
  return words
    .filter((w) => w.language === 'zh' && !isNewCard(w))
    .flatMap((w) => (book.idsOf.get(w.term.trim()) ?? []).map((word_id) => ({ word_id, status: w.status, lapses: w.lapses })));
}

/** The ids that open sentences; before "Bắt đầu" the first 100 words already count as learnt. */
export const knownIds = (book: HskBook, learnt: LearntWord[]) => new Set(learnt.length ? learnt.map((w) => w.word_id) : seededIds(book));

export interface ZhToday {
  /** cards due now, words the learner added themselves included */
  due: number;
  /** today's new words: the daily goal plus what was unlocked today, how many are done and how many are left */
  newAllowed: number;
  newDone: number;
  newLeft: number;
  /** the new words left for today: those already waiting in the notebook, then the next of the list */
  next: string[];
  /** the ones among them that still have to be put into the notebook */
  toAdd: HskWord[];
  reviewedToday: number;
  /** every word of the list is in the notebook */
  listDone: boolean;
}

/** The two tasks of the Chinese home page, counted like the review page counts them. */
export function zhToday(book: HskBook, words: VocabWord[], newToday: Set<string>, settings: HskSettings, now = new Date()): ZhToday {
  const mine = words.filter((w) => w.language === 'zh');
  const newAllowed = allowedToday(settings, now);
  const newDone = mine.filter((w) => newToday.has(w.id)).length;
  const { queue, counts } = buildReviewQueue(words, { language: 'zh', newLimit: newAllowed, newDoneToday: newDone, now });
  const waiting = queue.filter(isNewCard);
  const newLeft = Math.max(0, newAllowed - newDone);
  const have = zhTerms(words);
  const toAdd = nextWords(book, have, newLeft - waiting.length);
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  return {
    due: counts.due,
    newAllowed,
    newDone,
    newLeft: waiting.length + toAdd.length,
    next: [...waiting.map((w) => w.term), ...toAdd.map((w) => w.hz)],
    toAdd,
    reviewedToday: mine.filter((w) => w.last_reviewed_at && new Date(w.last_reviewed_at) >= midnight).length,
    listDone: nextWords(book, have, 1).length === 0,
  };
}

export type NotebookInsert = Omit<TablesInsert<'vocabulary'>, 'user_id' | 'language'>;

/** Until December 2026 the Chinese site kept its own progress: a row per word in hsk_cards … */
export type OldCard = HskCard;
/** … and the "Ôn từ vựng" cell with the typing level in hsk_review_inputs. */
export interface OldInput {
  word_id: string;
  input: string;
  correct: boolean;
  typing_level: number;
  typing_streak: number;
  last_typed_at: string | null;
}

/**
 * The first 100 words start in review without ever having been answered. A day's interval keeps them apart from new
 * words, whose first answer (from interval 0) counts against the day's new words. It does not move their next review.
 */
const KNOWN = { interval_days: 1 };

const noon = (day: string) => new Date(`${day}T12:00:00`).toISOString();
const later = (a: string | null | undefined, b: string | null | undefined) => Boolean(a && (!b || Date.parse(a) > Date.parse(b)));

export interface Move {
  insert: NotebookInsert[];
  update: { id: string; patch: Partial<NotebookInsert> }[];
  /** first answers given today on the old page, by word: they count as today's new words */
  learntToday: Map<string, Omit<TablesInsert<'vocabulary_reviews'>, 'vocabulary_id'>>;
}

/**
 * What to write to bring that progress into the notebook: words that are missing are inserted with their review dates,
 * typing level and Check; a word already there only takes what was done later on the old pages. Nothing newer is ever
 * overwritten, so running it again is harmless.
 */
export function planMove(book: HskBook, cards: OldCard[], inputs: OldInput[], notebook: VocabWord[], now = new Date()): Move {
  const mine = new Map(notebook.filter((w) => w.language === 'zh').map((w) => [w.term.trim(), w]));
  const inputOf = new Map(inputs.map((r) => [r.word_id, r]));
  // a word listed at two levels has one row in the notebook: the card reviewed last
  const best = new Map<string, OldCard>();
  for (const c of [...cards].sort((a, b) => a.word_id.localeCompare(b.word_id))) {
    const hz = book.byId.get(c.word_id)?.hz;
    if (hz && (!best.has(hz) || later(c.last_reviewed_at, best.get(hz)!.last_reviewed_at))) best.set(hz, c);
  }

  const insert: NotebookInsert[] = [];
  const update = new Map<string, Partial<NotebookInsert>>();
  const learntToday: Move['learntToday'] = new Map();
  for (const [hz, c] of best) {
    const w = book.byId.get(c.word_id)!;
    const progress = {
      status: c.status,
      interval_days: c.interval_days,
      ease_factor: c.ease_factor,
      repetitions: c.repetitions,
      lapses: c.lapses,
      due_at: c.due_at,
      last_reviewed_at: c.last_reviewed_at ?? noon(c.learned_on),
      ...(c.last_reviewed_at ? {} : KNOWN),
    };
    const row = mine.get(hz);
    if (row) {
      if (later(c.last_reviewed_at, row.last_reviewed_at)) update.set(row.id, progress);
      continue;
    }
    if (c.source === 'learn' && c.learned_on === localDay(now)) {
      const rating = c.interval_days < 1 ? 'again' : c.ease_factor < SRS.startEase ? 'hard' : 'good';
      learntToday.set(hz, { rating, prev_interval_days: 0, new_interval_days: c.interval_days, prev_ease: SRS.startEase, new_ease: c.ease_factor });
    }
    const t = inputOf.get(c.word_id);
    insert.push({
      ...toNotebookRow(w),
      ...progress,
      typing_level: t?.typing_level ?? 0,
      typing_streak: t?.typing_streak ?? 0,
      last_typed_at: t?.last_typed_at ?? null,
      review_input: t?.input ?? '',
      review_correct: t?.correct ?? false,
      // the day it was learnt, in the order of the sheet
      created_at: new Date(Date.parse(noon(c.learned_on)) + insert.length).toISOString(),
    });
  }
  for (const t of inputs) {
    const row = mine.get(book.byId.get(t.word_id)?.hz ?? '');
    if (!row) continue;
    const patch = {
      ...(later(t.last_typed_at, row.last_typed_at) ? { typing_level: t.typing_level, typing_streak: t.typing_streak, last_typed_at: t.last_typed_at } : {}),
      ...(t.input && !row.review_input ? { review_input: t.input, review_correct: t.correct } : {}),
    };
    if (Object.keys(patch).length) update.set(row.id, { ...update.get(row.id), ...patch });
  }
  return { insert, update: [...update].map(([id, patch]) => ({ id, patch })), learntToday };
}

/** First visit: the first 100 HSK4 words were known before the site existed. They start in review, 20 due a day. */
export function seedNotebook(seeded: HskWord[], now = new Date(), perDay = 20): NotebookInsert[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return toNotebookRows(seeded, now).map((r, i) => ({
    ...r,
    ...KNOWN,
    status: 'learning' as const,
    due_at: new Date(start.getTime() + Math.floor(i / perDay) * 86_400_000).toISOString(),
    last_reviewed_at: new Date(start.getTime() - 43_200_000).toISOString(),
  }));
}
