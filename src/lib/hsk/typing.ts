import { compareChinese } from '@/lib/compare/chinese';
import type { CompareResult } from '@/lib/compare';
import { splitAt, type Gap } from './session';
import type { HskWord } from './words';

/**
 * "Luyện gõ từ" of the word list, the same as the English notebook: one word at a time, 15 a round, and each word
 * has a typing level 0–4 shown as four dots. A right first answer moves the level up one, a wrong one down one.
 * Which words come up follows the forgetting curve (see retention). The exercise gets harder with the level, in the same
 * three kinds as the review: listen → look at the characters → fill the gap in an example (no hints unless clicked).
 */
export type TypingMode = 'listen' | 'copy' | 'cloze';

export const MODE_INFO: Record<TypingMode, { title: string; help: string }> = {
  listen: { title: 'Nghe', help: 'Nghe rồi gõ chữ Hán.' },
  copy: { title: 'Nhìn chữ', help: 'Nhìn chữ Hán rồi gõ lại đúng chữ đó.' },
  cloze: { title: 'Điền vào câu', help: 'Gõ chữ Hán còn thiếu trong câu.' },
};

/** Typing progress of a word (columns of hsk_review_inputs). */
export interface TypingState {
  word_id: string;
  typing_level: number;
  typing_streak: number;
  last_typed_at: string | null;
}

export const QUEUE_SIZE = 15;
/** most words when practising a hand-picked selection (same as the English notebook) */
export const MAX_PICKED = 50;

/**
 * Forgetting curve: how likely the learner still types a word right now, R = e^(−t / S).
 * t = time since the word was last practised (typed here or reviewed on Hôm nay); S = how long its memory lasts,
 * the longer of: the review interval, and a typing stability that doubles with each right answer in a row
 * (½ day, 1, 2, 4, 8 … days; 6 hours after a mistake). Each time the word was forgotten in review cuts S.
 * A word never practised at all has R = 0.
 */
export interface ReviewInfo {
  interval_days: number;
  lapses: number;
  last_reviewed_at: string | null;
}

const DAY = 86_400_000;

export function stabilityDays(t: TypingState | undefined, c: ReviewInfo | undefined): number {
  const typing = !t?.last_typed_at ? 0 : t.typing_streak === 0 ? 0.25 : 0.5 * 2 ** Math.min(t.typing_streak - 1, 8);
  const review = c?.last_reviewed_at ? Math.max(c.interval_days, 0.25) : 0;
  return Math.max(typing, review) / (1 + 0.3 * (c?.lapses ?? 0));
}

export function retention(t: TypingState | undefined, c: ReviewInfo | undefined, now = new Date()): number {
  const last = Math.max(t?.last_typed_at ? Date.parse(t.last_typed_at) : 0, c?.last_reviewed_at ? Date.parse(c.last_reviewed_at) : 0);
  const s = stabilityDays(t, c);
  if (!last || s <= 0) return 0;
  const days = Math.max(0, now.getTime() - last) / DAY;
  return Math.exp(-days / s);
}

/** Below this the word is worth typing again (about 1 in 5 chance of a slip). */
export const RECALL_TARGET = 0.8;

function rng(seed: number) {
  let x = seed >>> 0 || 1;
  return () => ((x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
}

/**
 * Practice queue on the forgetting curve: the 15 words most likely forgotten right now (lowest R), with a little
 * randomness so equal words mix, then shown in random order. Words at typing level 4 come back too once their R drops
 * below 80 %. Picked words keep their order (up to 50).
 */
export function buildQueue(
  pool: HskWord[],
  state: Map<string, TypingState>,
  opts: { ids?: string[]; limit?: number; cards?: Map<string, ReviewInfo>; now?: Date; seed?: number } = {},
): HskWord[] {
  if (opts.ids?.length) {
    const byId = new Map(pool.map((w) => [w.id, w]));
    return opts.ids.map((id) => byId.get(id)).filter((w): w is HskWord => Boolean(w)).slice(0, MAX_PICKED);
  }
  const now = opts.now ?? new Date();
  const rand = rng(opts.seed ?? now.getTime());
  const scored = pool
    .map((w) => ({ w, r: retention(state.get(w.id), opts.cards?.get(w.id), now), level: state.get(w.id)?.typing_level ?? 0 }))
    .filter((x) => x.level < 4 || x.r < RECALL_TARGET)
    // ±0.05 jitter: words about as likely forgotten come in a random mix
    .map((x) => ({ ...x, key: x.r + (rand() - 0.5) * 0.1 }))
    .sort((a, b) => a.key - b.key)
    .slice(0, opts.limit ?? QUEUE_SIZE)
    .map((x) => x.w);
  for (let i = scored.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [scored[i], scored[j]] = [scored[j]!, scored[i]!];
  }
  return scored;
}

export interface Exercise {
  mode: TypingMode;
  cloze: Gap | null;
}

/**
 * Harder as the level rises (the 0–4 dots stay as in the English notebook): level 0 listen, 1 look at the characters,
 * 2–4 fill the gap in an example. A word without an example sentence stays on "look at the characters".
 */
export function exerciseFor(w: HskWord, level: number): Exercise {
  const wanted: TypingMode[] = ['listen', 'copy', 'cloze', 'cloze', 'cloze'];
  const mode = wanted[Math.min(Math.max(level, 0), 4)]!;
  if (mode === 'cloze') {
    const gaps = w.ex.map((e) => splitAt(e, w.hz)).filter((g): g is Gap => Boolean(g));
    const cloze = gaps[level % Math.max(1, gaps.length)] ?? null;
    return cloze ? { mode, cloze } : { mode: 'copy', cloze: null };
  }
  return { mode, cloze: null };
}

export const checkTyping = (w: HskWord, typed: string): CompareResult => compareChinese(w.hz, typed, { ignorePunctuation: true });

/** Same rule as the English typing level: right → +1 (max 4), wrong → −1 (min 0). */
export function afterTyping(prev: TypingState | undefined, word_id: string, correct: boolean, now = new Date()): TypingState {
  const level = prev?.typing_level ?? 0;
  return {
    word_id,
    typing_level: correct ? Math.min(level + 1, 4) : Math.max(level - 1, 0),
    typing_streak: correct ? (prev?.typing_streak ?? 0) + 1 : 0,
    last_typed_at: now.toISOString(),
  };
}
