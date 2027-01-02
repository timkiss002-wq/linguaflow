import type { CompareResult } from '@/lib/compare';
import { compareEnglish } from '@/lib/compare/english';

/** Checking a whole English sentence against its accepted answers, shared by every exercise where a sentence is typed. */

/** don't → do not, I'm → I am, it's → it is… so either form of an answer is accepted. */
export function expandContractions(s: string): string {
  return s
    .replace(/[’‘`´]/g, "'")
    .replace(/\bwon't\b/gi, 'will not')
    .replace(/\bcan't\b/gi, 'can not')
    .replace(/\bcannot\b/gi, 'can not')
    .replace(/\bshan't\b/gi, 'shall not')
    .replace(/n't\b/gi, ' not')
    .replace(/\b(i)'m\b/gi, '$1 am')
    .replace(/'re\b/gi, ' are')
    .replace(/'ve\b/gi, ' have')
    .replace(/'ll\b/gi, ' will')
    .replace(/'d\b/gi, ' would')
    .replace(/\b(it|he|she|that|there|what|here|who|where|how)'s\b/gi, '$1 is');
}

export type Verdict = 'correct' | 'spelling' | 'wrong';

export interface Checked {
  verdict: Verdict;
  /** the accepted answer closest to what was typed */
  closest: string;
  diff: CompareResult;
}

/** Compare a sentence with every accepted answer; keep the closest. Punctuation and capitals don't count. */
export function checkTranslation(item: { en: string[] }, typed: string): Checked {
  const mine = expandContractions(typed);
  let best: Checked | null = null;
  for (const answer of item.en) {
    const diff = compareEnglish(expandContractions(answer), mine, { ignorePunctuation: true });
    const onlySpelling = !diff.isCorrect && Object.entries(diff.counts).every(([k, v]) => v === 0 || k === 'misspelled' || k === 'punctuation');
    const verdict: Verdict = diff.isCorrect ? 'correct' : onlySpelling ? 'spelling' : 'wrong';
    const c = { verdict, closest: answer, diff };
    if (verdict === 'correct') return c;
    if (!best || rank(c) > rank(best)) best = c;
  }
  return best!;
}
const rank = (c: Checked) => (c.verdict === 'spelling' ? 1000 : 0) + c.diff.accuracy;

/**
 * Results of the grammar topics of before 02/01/2027 (their pages are gone). Only read, so that the days they were
 * learnt on keep their tick in the plan.
 */
export interface TopicProgress {
  best: number;
  total: number;
  at: string;
  /** passed under the shared rule: ≥ 50 % first try, or the wrong ones redone */
  passed?: boolean;
}

/** Pass mark of both steps of a topic. */
export const PASS = 0.5;

const read = (key: string): Record<string, TopicProgress> => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, TopicProgress>;
  } catch {
    return {};
  }
};
export const readProgress = () => read('grammar:progress');
export const readQuiz = () => read('grammar:quiz');
