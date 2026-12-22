import unit from '../../../content/english-it/unit-1.json';

export interface FixedItem {
  id: string;
  q: string;
  /** accepted answers; the first one is shown */
  a: string[];
  /** why, in Vietnamese */
  w: string;
  /** the two options of a "choose the correct form" question */
  o?: string[];
}
export interface FixedExercise {
  id: string;
  title: string;
  intro: string;
  kind: 'input' | 'choice' | 'long';
  items: FixedItem[];
}
export interface AiSet {
  id: string;
  title: string;
  /** exercises that must be finished first */
  after: string[];
  items: { id: string; vi: string; en: string }[];
}

export const EXERCISES = unit.exercises as FixedExercise[];
export const AI_SETS: AiSet[] = unit.ai;

export const exerciseTask = (id: string) => `english-it:${id}`;

/**
 * Answers must be the same as the key, word for word. Only what is not English knowledge is ignored: capitals, extra
 * spaces, curly or straight quotes, the final full stop, short forms (haven't = have not) and -ise/-ize spelling.
 */
export function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not')
    .replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
    .replace(/(\w{3,})iz(e|es|ed|ing|ation)\b/g, '$1is$2')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim()
    .replace(/[\s.!?]+$/, '');
}

export const sameAnswer = (typed: string, accepted: string[]) => typed.trim() !== '' && accepted.some((a) => normalise(a) === normalise(typed));
