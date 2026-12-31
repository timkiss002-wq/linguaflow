import grammarJson from '../../../content/zh/grammar.json';

/**
 * Grammar points and sentence building (排列词语成句, as in the HSK writing paper). Written in content/zh/arrange.txt;
 * scripts/build-zh-arrange.ts checks them: only words the learner knew before and words of the road (hsk3–5.json).
 */
interface Written {
  zh: string;
  py: string;
  vi: string;
  /** words of the road (ids) the learner must have learnt before seeing this sentence */
  need?: string[];
}
export interface GrammarSentence extends Written {
  /** ba-3: the third sentence of the point "ba" */
  id: string;
  /** the pieces to put in order (without the closing punctuation) */
  parts: string[];
  /** other orders that are also correct */
  alt?: string[];
}
export interface GrammarPoint {
  id: string;
  title: string;
  pattern: string;
  explain: string;
  /** what to mind about the word order */
  note: string;
  /** shown in the lesson; never among the sentences to build */
  examples: Written[];
  sentences: GrammarSentence[];
}

/** In the order they are learnt. */
export const POINTS = (grammarJson as { points: GrammarPoint[] }).points;
const pointOf = new Map(POINTS.flatMap((p) => p.sentences.map((s) => [s.id, p] as const)));
const sentenceOf = new Map(POINTS.flatMap((p) => p.sentences.map((s) => [s.id, s] as const)));
export const pointById = (id: string | undefined) => POINTS.find((p) => p.id === id);
export const pointOfSentence = (id: string) => pointOf.get(id)!;
export const sentenceById = (id: string) => sentenceOf.get(id);

export const usable = (s: Pick<Written, 'need'>, learnt: Set<string>) => (s.need ?? []).every((id) => learnt.has(id));
export const usableOf = (p: GrammarPoint, learnt: Set<string>) => p.sentences.filter((s) => usable(s, learnt));

/** The first word of the road still to be learnt before more sentences of this point open. */
export function nextWordFor(p: GrammarPoint, learnt: Set<string>): string | null {
  const waiting = p.sentences.filter((s) => !usable(s, learnt)).map((s) => [...(s.need ?? [])].filter((id) => !learnt.has(id)).sort().at(-1)!);
  return waiting.sort()[0] ?? null;
}
