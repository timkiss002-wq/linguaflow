import { schedule, type CardStatus, type Rating, type SrsMode } from '@/lib/srs/sm2';
import { SRS } from '@/lib/srs/config';
import { type HskBook, type HskLevel, LEVELS, levelOf } from './words';

/** Progress of one word: a row of ko_cards (Korean), or of the old hsk_cards (Chinese, now in the notebook). */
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

/** New words for today: the daily goal, plus what was unlocked today. */
export const allowedToday = (s: HskSettings, now = new Date()) => s.daily_new + (s.bonus_day === localDay(now) ? s.bonus : 0);

/** Settings after "unlock 20 more" (adds to today's extra; an old day's extra no longer counts). */
export function unlockMore(settings: HskSettings, now = new Date()): HskSettings {
  const day = localDay(now);
  const current = settings.bonus_day === day ? settings.bonus : 0;
  return { ...settings, bonus_day: day, bonus: current + unlockStep(settings) };
}

/** A word of the list the learner has started, with what the pages show about it. */
export type LearntWord = Pick<HskCard, 'word_id' | 'status' | 'lapses'>;

export interface LevelProgress {
  level: HskLevel;
  /** words of the exam at this level (level 3: HSK 1–3 together) */
  total: number;
  /** known before the road, not taught */
  known: number;
  /** learnt here (learning or reviewed) */
  started: number;
  /** interval ≥ 21 days */
  mastered: number;
}

export function progress(book: HskBook, cards: LearntWord[]): LevelProgress[] {
  return LEVELS.map((level) => {
    const mine = cards.filter((c) => levelOf(c.word_id) === level);
    const known = book.known[level].length;
    const toLearn = book.all.filter((w) => levelOf(w.id) === level).length;
    return { level, total: known + toLearn, known, started: mine.length, mastered: mine.filter((c) => c.status === 'mastered').length };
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
