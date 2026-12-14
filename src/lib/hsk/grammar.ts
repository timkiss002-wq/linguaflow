import grammarJson from '../../../content/zh/grammar.json';
import { shuffle } from './session';

/** HSK4 grammar points and sentence-building (排列词语成句, as in the HSK writing paper). */
export interface GrammarSentence {
  zh: string;
  vi: string;
  /** the pieces to put in order (without the closing punctuation) */
  parts: string[];
  /** other orders that are also correct */
  alt?: string[];
  /** words of the sheet (ids) the learner must have learnt before seeing this sentence */
  need?: string[];
  /** uses a word outside the sheet: never shown */
  off?: boolean;
}

export interface GrammarPoint {
  id: string;
  title: string;
  pattern: string;
  explain: string;
  sentences: GrammarSentence[];
}

export const POINTS = (grammarJson as { points: GrammarPoint[] }).points;

export const usable = (s: GrammarSentence, learnt: Set<string>) => !s.off && (s.need ?? []).every((id) => learnt.has(id));
export const usableOf = (p: GrammarPoint, learnt: Set<string>) => p.sentences.filter((s) => usable(s, learnt));

/** The first word of the sheet still to be learnt before more sentences of this point open. */
export function nextWordFor(p: GrammarPoint, learnt: Set<string>): string | null {
  const waiting = p.sentences.filter((s) => !s.off && !usable(s, learnt)).map((s) => [...(s.need ?? [])].filter((id) => !learnt.has(id)).sort().at(-1)!);
  return waiting.sort()[0] ?? null;
}

/** Pieces in a random order that is not already the answer. */
export function scramble(s: GrammarSentence, seed: number): string[] {
  const mixed = shuffle(s.parts, seed);
  return mixed.join('') === s.parts.join('') ? [...mixed.slice(1), mixed[0]!] : mixed;
}

const han = (s: string) => s.replace(/[\s\p{P}]/gu, '');

export const rightOrder = (s: GrammarSentence, chosen: string[]) => [s.zh, ...(s.alt ?? [])].some((t) => han(t) === han(chosen.join('')));
