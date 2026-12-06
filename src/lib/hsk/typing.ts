import { compareChinese } from '@/lib/compare/chinese';
import type { CompareResult } from '@/lib/compare';
import { splitAt, type Gap } from './session';
import type { HskWord } from './words';

/**
 * "Luyện gõ từ" of the word list, the same as the English notebook: one word at a time, 15 a round, and each word
 * has a typing level 0–4 shown as four dots. A right first answer moves the level up one, a wrong one down one; at 4
 * the word leaves typing practice. The exercise gets harder with the level, in the learner's order:
 * listen → meaning → look at the characters → fill the gap in an example.
 */
export type TypingMode = 'listen' | 'meaning' | 'copy' | 'cloze';

export const MODE_INFO: Record<TypingMode, { title: string; help: string }> = {
  listen: { title: 'Nghe', help: 'Nghe rồi gõ chữ Hán.' },
  meaning: { title: 'Nghĩa', help: 'Gõ chữ Hán có nghĩa này.' },
  copy: { title: 'Nhìn chữ', help: 'Nhìn chữ Hán rồi gõ lại đúng chữ đó.' },
  cloze: { title: 'Trong câu', help: 'Gõ chữ Hán còn thiếu trong câu.' },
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
 * Practice queue, like the English notebook: picked words keep their order (up to 50). Otherwise words still being
 * learnt (level < 4): answered wrong last time first, then never practised (in the sheet's order), then the least
 * recently practised — 15 a round.
 */
export function buildQueue(pool: HskWord[], state: Map<string, TypingState>, opts: { ids?: string[]; limit?: number } = {}): HskWord[] {
  if (opts.ids?.length) {
    const byId = new Map(pool.map((w) => [w.id, w]));
    return opts.ids.map((id) => byId.get(id)).filter((w): w is HskWord => Boolean(w)).slice(0, MAX_PICKED);
  }
  const s = (w: HskWord) => state.get(w.id);
  const rank = (w: HskWord) => {
    const t = s(w);
    return t?.last_typed_at && t.typing_streak === 0 ? 0 : !t?.last_typed_at ? 1 : 2;
  };
  return pool
    .filter((w) => (s(w)?.typing_level ?? 0) < 4)
    .sort((a, b) => {
      const r = rank(a) - rank(b);
      if (r) return r;
      if (rank(a) === 1) return a.id.localeCompare(b.id);
      return (s(a)?.last_typed_at ?? '').localeCompare(s(b)?.last_typed_at ?? '');
    })
    .slice(0, opts.limit ?? QUEUE_SIZE);
}

export interface Exercise {
  mode: TypingMode;
  cloze: Gap | null;
}

/** Harder as the level rises; a word without an example sentence stays on "look at the characters" at level 3. */
export function exerciseFor(w: HskWord, level: number): Exercise {
  const wanted: TypingMode[] = ['listen', 'meaning', 'copy', 'cloze', 'cloze'];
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
