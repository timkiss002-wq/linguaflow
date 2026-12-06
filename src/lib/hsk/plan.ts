import { schedule, type CardStatus, type Rating, type SrsMode } from '@/lib/srs/sm2';
import { SRS } from '@/lib/srs/config';
import { type HskBook, type HskLevel, LEVELS, levelOf, seededIds } from './words';

/** Progress of one word (a row of hsk_cards). */
export interface HskCard {
  word_id: string;
  status: CardStatus;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  lapses: number;
  due_at: string;
  learned_on: string;
  source: 'learn' | 'seed';
  last_reviewed_at: string | null;
}

export interface HskSettings {
  daily_new: number;
  bonus_day: string | null;
  bonus: number;
}

export const DEFAULT_HSK_SETTINGS: HskSettings = { daily_new: 20, bonus_day: null, bonus: 0 };
/** Words are learnt and reviewed 10 at a time, like the English review. */
export const BATCH = 10;
/** "Mở khóa thêm": one more day's worth of new words. */
export const unlockStep = (s: HskSettings) => s.daily_new;

/** Learner's local calendar day, YYYY-MM-DD. */
export const localDay = (d = new Date()) => d.toLocaleDateString('en-CA');

export interface Today {
  /** words due now, most overdue first */
  due: string[];
  /** new words still allowed today */
  newLeft: number;
  /** today's allowance (daily goal + unlocked extra) */
  newAllowed: number;
  /** new words started today */
  newDone: number;
  /** the next new words in the sheet's order (up to newLeft) */
  nextNew: string[];
  /** reviews already done today (seed + learn cards answered today) */
  reviewedToday: number;
}

export function today(book: HskBook, cards: HskCard[], settings: HskSettings, now = new Date()): Today {
  const day = localDay(now);
  const started = new Set(cards.map((c) => c.word_id));
  const due = cards
    .filter((c) => new Date(c.due_at).getTime() <= now.getTime())
    .sort((a, b) => a.due_at.localeCompare(b.due_at) || a.word_id.localeCompare(b.word_id))
    .map((c) => c.word_id);
  const newDone = cards.filter((c) => c.source === 'learn' && c.learned_on === day).length;
  const newAllowed = settings.daily_new + (settings.bonus_day === day ? settings.bonus : 0);
  const newLeft = Math.max(0, newAllowed - newDone);
  const nextNew: string[] = [];
  for (const w of book.all) {
    if (nextNew.length >= newLeft) break;
    if (!started.has(w.id)) nextNew.push(w.id);
  }
  const startOfDay = new Date(`${day}T00:00:00`).getTime();
  const reviewedToday = cards.filter((c) => c.last_reviewed_at && new Date(c.last_reviewed_at).getTime() >= startOfDay).length;
  return { due, newLeft, newAllowed, newDone, nextNew, reviewedToday };
}

/** Today's new words taken from one level only (the word list's "Thêm 20 từ" on the HSK5 tab starts HSK5). */
export function nextNewInLevel(book: HskBook, cards: HskCard[], level: HskLevel, count: number): string[] {
  const started = new Set(cards.map((c) => c.word_id));
  return book.all.filter((w) => levelOf(w.id) === level && !started.has(w.id)).slice(0, Math.max(0, count)).map((w) => w.id);
}

/** Settings after "unlock 20 more" (adds to today's extra; an old day's extra no longer counts). */
export function unlockMore(settings: HskSettings, now = new Date()): HskSettings {
  const day = localDay(now);
  const current = settings.bonus_day === day ? settings.bonus : 0;
  return { ...settings, bonus_day: day, bonus: current + unlockStep(settings) };
}

/**
 * The first 200 HSK4 words go straight into review, 20 due per day from today (so day one is not 200 cards):
 * words 1–20 today, 21–40 tomorrow …
 */
export function seedRows(book: HskBook, now = new Date(), perDay = 20) {
  const day = localDay(now);
  const start = new Date(`${day}T00:00:00`);
  return seededIds(book).map((word_id, i) => ({
    word_id,
    status: 'learning' as const,
    interval_days: 0,
    ease_factor: SRS.startEase,
    repetitions: 0,
    lapses: 0,
    due_at: new Date(start.getTime() + Math.floor(i / perDay) * 86_400_000).toISOString(),
    learned_on: day,
    source: 'seed' as const,
    last_reviewed_at: null,
  }));
}

export interface LevelProgress {
  level: HskLevel;
  total: number;
  /** started (learning or reviewed) */
  started: number;
  /** interval ≥ 21 days */
  mastered: number;
}

export function progress(book: HskBook, cards: HskCard[]): LevelProgress[] {
  return LEVELS.map((level) => {
    const mine = cards.filter((c) => levelOf(c.word_id) === level);
    return { level, total: book.count[level], started: mine.length, mastered: mine.filter((c) => c.status === 'mastered').length };
  });
}

/** The word's progress after a batch: scheduled from the mistakes, same SRS setting as the English review. */
export function afterBatch(word_id: string, prev: HskCard | undefined, rating: Rating, mode: SrsMode, now = new Date()): HskCard {
  const state = prev ?? { status: 'new' as const, interval_days: 0, ease_factor: SRS.startEase, repetitions: 0 };
  const next = schedule(state, rating, mode, now);
  return {
    word_id,
    status: next.status,
    interval_days: next.interval_days,
    ease_factor: next.ease_factor,
    repetitions: next.repetitions,
    lapses: (prev?.lapses ?? 0) + (rating === 'again' && prev ? 1 : 0),
    due_at: next.due_at.toISOString(),
    learned_on: prev?.learned_on ?? localDay(now),
    source: prev?.source ?? 'learn',
    last_reviewed_at: now.toISOString(),
  };
}
