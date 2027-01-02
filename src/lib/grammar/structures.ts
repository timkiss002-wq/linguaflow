import data from '../../../content/grammar/structures.json';
import type { Mcq } from '@/lib/practice-daily';
import type { WriteItem } from '@/lib/practice/items';

/**
 * The grammar of the English site since 02/01/2027: the sentence structures ZIM teaches for IELTS Writing and Speaking, in
 * five groups. Each has its formulas, examples, usual mistakes, three or four points for the daily lesson
 * (lib/grammar-ways), ten multiple-choice questions and four sentences to rewrite.
 * Content: content/grammar/structures.txt (our own sentences) → node scripts/build-grammar.mjs.
 */

export interface CardSentence {
  vi: string;
  before: string;
  answer: string;
  after: string;
  wrong: string;
  also?: string[];
}
export interface ErrorSentence {
  before: string;
  wrong: string;
  right: string[];
  after: string;
}
export interface StructurePoint {
  /** `${structure}/${point}` */
  id: string;
  name: string;
  rule: string;
  cards: CardSentence[];
  errors: ErrorSentence[];
}
export interface Rewrite {
  q: string;
  /** the answer begins with these words … */
  start?: string;
  /** … or has to use these */
  use?: string;
  en: string[];
  w: string;
}
export interface Structure {
  id: string;
  name: string;
  en: string;
  /** where it earns marks: Task 1, Task 2, Speaking… */
  uses: string[];
  /** the ZIM lesson the structure follows */
  source: { title: string; url: string };
  formulas: string[];
  examples: { en: string; vi: string; use: string }[];
  mistakes: { wrong: string; right: string; why: string }[];
  points: StructurePoint[];
  quiz: { q: string; o: string[]; a: number; w: string }[];
  rewrite: Rewrite[];
}
export interface StructureGroup {
  id: string;
  name: string;
  structures: Structure[];
}

export const GROUPS = (data as { groups: StructureGroup[] }).groups;
export const STRUCTURES = GROUPS.flatMap((g) => g.structures);
export const structureById = (id: string | undefined) => STRUCTURES.find((s) => s.id === id);

/** Where the grammar topics of before 02/01/2027 live now, so that old links still lead to the right page. */
const OLD_TOPICS: Record<string, string> = {
  'nouns-articles': 'noun-phrases',
  agreement: 'sv-agreement',
  'present-simple': 'tenses',
  'past-simple': 'tenses',
  'present-perfect': 'tenses',
  future: 'tenses',
  passive: 'passive-voice',
  'verb-patterns': 'verb-complements',
  'word-order': 'word-forms',
  comparison: 'comparisons',
  'contrast-cause': 'concession',
  linking: 'compound-linkers',
  relative: 'relative-clauses',
  conditionals: 'conditional-clauses',
  'conditionals-3': 'conditional-clauses',
  modals: 'modals-hedging',
  trends: 'trends-task1',
};
export const movedTopic = (id: string | undefined) => (id ? OLD_TOPICS[id] : undefined);

/** Keys of the best scores (lib/practice/results). */
export const quizTask = (id: string) => `cau-truc:${id}:trac-nghiem`;
export const rewriteTask = (id: string) => `cau-truc:${id}:viet-lai`;

export const quizItems = (s: Structure): Mcq[] => s.quiz.map((x, i) => ({ id: `st:${s.id}:${i}`, q: x.q, o: x.o, a: x.a, w: x.w, label: s.name }));

export const rewriteItems = (s: Structure): WriteItem[] =>
  s.rewrite.map((r, i) => ({ key: `${s.id}:${i}`, prompt: r.q, en: r.en, why: r.w, start: r.start, use: r.use, inflection: true }));
