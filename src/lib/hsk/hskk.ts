import promptsJson from '../../../content/zh/hskk.json';
import type { ExampleNote } from './words';

/**
 * HSKK speaking practice without a microphone. A prompt at the learner's HSK level, 8 minutes in all:
 * 1 minute with ideas and a plan on screen, then the ideas are hidden and 7 minutes to type what they would say.
 * The text is only saved — nothing is graded.
 */

export interface HskkWord {
  hz: string;
  py: string;
  vi: string;
  level: number;
}

/** The levels with prompts to practise. A few HSK6 ones stay in the file: answers saved to them still show their question. */
export type HskkLevel = 4 | 5;
export const HSKK_LEVELS: HskkLevel[] = [4, 5];

export interface HskkPrompt {
  id: string;
  level: HskkLevel | 6;
  topic: string;
  q: string;
  qNotes?: ExampleNote[];
  qvi: string;
  /** how to build the answer: what to say (Vietnamese) + a Chinese sentence frame */
  steps: { vi: string; zh: string; notes?: ExampleNote[] }[];
  ideas: string[];
  /** words from the learner's sheet worth using */
  words: HskkWord[];
}

export const PROMPTS = (promptsJson as { prompts: HskkPrompt[] }).prompts;
export const promptById = (id: string) => PROMPTS.find((p) => p.id === id);

export const HINT_SECONDS = 60;
export const WRITE_SECONDS = 7 * 60;
export const TOTAL_SECONDS = HINT_SECONDS + WRITE_SECONDS;
/** about what one minute of speaking is */
export const TARGET_CHARS = [150, 200] as const;

export type Phase = 'hint' | 'write' | 'done';

/** Where the 8 minutes are, from the start time (so a background tab or a slow timer never drifts). */
export function clock(startedAt: number, now: number): { phase: Phase; left: number; total: number } {
  const t = Math.max(0, (now - startedAt) / 1000);
  const total = Math.max(0, Math.ceil(TOTAL_SECONDS - t));
  if (t < HINT_SECONDS) return { phase: 'hint', left: Math.ceil(HINT_SECONDS - t), total };
  if (t < TOTAL_SECONDS) return { phase: 'write', left: Math.ceil(TOTAL_SECONDS - t), total };
  return { phase: 'done', left: 0, total: 0 };
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Chinese characters typed (what counts for "1 minute of speaking"). */
export const hanCount = (s: string) => (s.match(/\p{Script=Han}/gu) ?? []).length;

/**
 * Today's suggested prompt at a level: one not done yet, with the most of its words already learnt
 * (so the topic fits what is being studied); ties keep the list order.
 */
export function suggest(level: HskkLevel, learned: Set<string>, done: Set<string>): HskkPrompt | undefined {
  const list = PROMPTS.filter((p) => p.level === level);
  const pool = list.filter((p) => !done.has(p.id));
  const score = (p: HskkPrompt) => p.words.filter((w) => learned.has(w.hz)).length / Math.max(1, p.words.length);
  return [...(pool.length ? pool : list)].sort((a, b) => score(b) - score(a))[0];
}
