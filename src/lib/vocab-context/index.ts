import set1 from '../../../content/exercise-sets/vocab-1.json';
import set2 from '../../../content/exercise-sets/vocab-2.json';
import type { Question } from '@/lib/ielts/tests';
import type { Mcq } from '@/lib/practice-daily';
import type { VocabRow } from '@/lib/vocab/csv';
import { normalizePos } from '@/lib/vocab/pos';

/**
 * "Ôn từ" (Luyện thi → Bài tập tổng hợp): words of the learner's own list met again in context — closest meaning,
 * opposite meaning, a gap-fill text, and a passage whose summary is completed by dragging phrases into the gaps.
 * Every tested word comes with other ways to say it, collected in the paraphrase table once its part is done.
 */

/** A new word to learn beside a known one, with a sentence that contains it exactly (used as a gap when it is reviewed). */
export interface ParaWord {
  w: string;
  pos: string;
  vi: string;
  ex: string;
}

/** A word of the learner's list, words that mean the same (syn) and the opposite (ant). */
export interface ParaRow {
  t: string;
  vi: string;
  syn: ParaWord[];
  ant: ParaWord[];
  /** id of the question that tests this word */
  from?: string;
}

export type ChoiceItem = Mcq & ParaRow;

export interface SummaryPart {
  passageTitle: string;
  /** [label, text] */
  passage: string[][];
  title: string;
  /** the summary; "[29]" is gap 29 */
  text: string;
  /** phrases to choose from, more than there are gaps */
  box: { t: string; vi: string }[];
  /** `text` is the sentence of the summary with its gaps filled in, so it can be compared with the passage */
  questions: (Question & { answer: string })[];
  rows: ParaRow[];
  /** words of the learner's list used in the passage */
  vocab: { w: string; vi: string }[];
}

export interface VocabSet {
  id: string;
  title: string;
  theme: string;
  closest: ChoiceItem[];
  opposite: ChoiceItem[];
  cloze: { title: string; text: string; vi: string; items: Mcq[]; rows: ParaRow[] };
  summary: SummaryPart;
}

export const VOCAB_SETS = [set1, set2] as unknown as VocabSet[];

export const PARTS = [
  { id: 'closest', title: 'Đồng nghĩa' },
  { id: 'opposite', title: 'Trái nghĩa' },
  { id: 'cloze', title: 'Điền từ' },
  { id: 'summary', title: 'Kéo thả tóm tắt' },
] as const;
export type PartId = (typeof PARTS)[number]['id'];

export const partTask = (setId: string, part: PartId) => `bai-tap:${setId}:${part}`;

export function partSize(set: VocabSet, part: PartId): number {
  if (part === 'summary') return set.summary.questions.length;
  return part === 'cloze' ? set.cloze.items.length : set[part].length;
}

export const setSize = (set: VocabSet) => PARTS.reduce((n, p) => n + partSize(set, p.id), 0);

/** Id of a summary gap in the "answered wrong" list, in the same series as the set's other questions ("vb1:29"). */
export const gapId = (set: VocabSet, n: number) => `${set.closest[0]!.id.split(':')[0]}:${n}`;

const rowsOfPart = (set: VocabSet, part: PartId): ParaRow[] =>
  part === 'cloze' || part === 'summary' ? set[part].rows : set[part].map(({ id, t, vi, syn, ant }) => ({ t, vi, syn, ant, from: id }));

/** The paraphrase table: the rows of the finished parts, words answered wrong first. */
export function paraphraseRows(set: VocabSet, done: (part: PartId) => boolean, wrong: Record<string, number>): (ParaRow & { missed: boolean })[] {
  return PARTS.filter((p) => done(p.id))
    .flatMap((p) => rowsOfPart(set, p.id))
    .map((r) => ({ ...r, missed: Boolean(r.from && r.from in wrong) }))
    .sort((a, b) => Number(b.missed) - Number(a.missed));
}

/** The new words of some rows, as rows for the notebook: each keeps its own sentence and what it is a paraphrase of. */
export function toVocabRows(rows: ParaRow[]): VocabRow[] {
  const seen = new Set<string>();
  const out: VocabRow[] = [];
  for (const r of rows)
    for (const [list, relation] of [[r.syn, 'Cùng nghĩa với'], [r.ant, 'Trái nghĩa với']] as const)
      for (const w of list) {
        const key = w.w.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ term: w.w, meaning_vi: w.vi, topic: 'IELTS paraphrase', part_of_speech: normalizePos(w.pos), reading: null, context_sentence: w.ex, examples: [`${relation} “${r.t}” (${r.vi})`] });
      }
  return out;
}

export type SummaryPiece = { t: 'txt'; v: string } | { t: 'gap'; n: number };

export function splitSummary(text: string): SummaryPiece[] {
  return text
    .split(/(\[\d+\])/)
    .filter(Boolean)
    .map((p) => (/^\[\d+\]$/.test(p) ? { t: 'gap', n: Number(p.slice(1, -1)) } : { t: 'txt', v: p }));
}

/** Put a phrase into a gap. It leaves the gap it was in; if the new gap was taken, the two phrases change places. */
export function putAnswer(placed: Record<number, string>, n: number, phrase: string): Record<number, string> {
  const next = { ...placed };
  const from = Object.keys(placed).map(Number).find((k) => placed[k] === phrase);
  const old = placed[n];
  if (from !== undefined) delete next[from];
  if (from !== undefined && from !== n && old) next[from] = old;
  next[n] = phrase;
  return next;
}

/** Take the phrase out of a gap. */
export function clearGap(placed: Record<number, string>, n: number): Record<number, string> {
  const next = { ...placed };
  delete next[n];
  return next;
}
