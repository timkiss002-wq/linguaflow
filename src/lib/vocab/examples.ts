import ready from '../../../content/roadmap/notebook-examples.json';

const READY = new Map(Object.entries(ready as Record<string, string>));

/** The sentence written for an English word that had none (content/roadmap/vocab-examples.txt). */
export const readyExample = (term: string) => READY.get(term.trim().toLowerCase());

interface Sentences {
  term: string;
  language: string;
  context_sentence: string | null;
  examples: string[] | null;
}

/** An English word without any sentence gets its ready-made one; the learner's own sentences always win. */
export function withExample<T extends Sentences>(w: T): T {
  if (w.language !== 'en' || w.context_sentence || w.examples?.length) return w;
  const ex = readyExample(w.term);
  return ex ? { ...w, examples: [ex] } : w;
}
