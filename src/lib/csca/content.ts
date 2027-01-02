import chinese from '../../../content/csca/chinese.json';
import math from '../../../content/csca/math.json';
import { shuffle } from '@/lib/hsk/session';
import type { Subject } from './progress';

/** The CSCA exam booklets (content/csca/*.json), same order of questions and answers as the PDFs in public/csca. */
export type Gloss = [hz: string, py: string, vi: string];
export interface CscaQuestion {
  id: string;
  n: number;
  /** empty for a gap of a cloze passage: the gap number is the question */
  st: string;
  op: string[];
  a: number;
  vi: string;
  ex: string;
  gloss: string[][];
  passage?: Passage;
}
export interface Passage {
  title: string;
  zh: string[];
  vi: string;
  cloze: boolean;
  gloss: string[][];
}
export interface CscaWord {
  id: string;
  subject: Subject;
  stage: number;
  hz: string;
  py: string;
  pos?: string;
  vi: string;
  /** example (Chinese) or how the term is used in the paper (maths) */
  zh: string;
  ex: string;
}
/** One row of the sheet after ten words: what surrounds the gap, and the word that goes into it. */
export interface SheetRow {
  word: CscaWord;
  before: string;
  after: string;
  vi?: string;
  gloss: string[][];
  /** another word of the box that is also right */
  also?: string;
}
export type PartId = 'w1' | 'w2' | 'q';
export interface Part {
  id: PartId;
  name: string;
  title: string;
  words?: CscaWord[];
  rows?: SheetRow[];
  questions?: CscaQuestion[];
}
export interface Stage {
  n: number;
  title: string;
  zh?: string;
  parts: Part[];
  formulas: { zh: string; vi: string; tex: string }[];
}
export interface Section {
  title: string;
  zh?: string;
  tip?: string;
  questions: CscaQuestion[];
}
export interface SubjectContent {
  id: Subject;
  slug: string;
  name: string;
  zh: string;
  pdf: string;
  stages: Stage[];
  test: { name: string; minutes: number; sections: Section[]; note: string };
}

type RawQ = Omit<CscaQuestion, 'passage'> & { p?: number };
const questions = (raw: { questions: RawQ[]; passages?: Passage[] }): CscaQuestion[] =>
  raw.questions.map(({ p, ...q }) => ({ ...q, ...(p === undefined ? {} : { passage: raw.passages![p]! }) }));

/** 换言之 and 也就是说 mean the same: both are right in each other's sentence. */
const SAME: Record<string, string> = { 换言之: '也就是说', 也就是说: '换言之' };
export const wordId = (subject: Subject, hz: string) => `${subject}:${hz}`;

const ZH: SubjectContent = {
  id: 'zh',
  slug: 'tieng-trung',
  name: 'Tiếng Trung xã hội',
  zh: '文科中文',
  pdf: '/csca/CSCA-Tieng-Trung-xa-hoi.pdf',
  stages: chinese.stages.map((s) => ({
    n: s.n,
    title: s.title,
    formulas: [],
    parts: [
      ...s.groups.map((g, i): Part => {
        const words = g.words.map((w): CscaWord => ({ ...w, id: wordId('zh', w.hz), subject: 'zh', stage: s.n }));
        return {
          id: i ? 'w2' : 'w1',
          name: `10 từ nhóm ${i + 1}`,
          title: g.title,
          words,
          rows: g.gaps.map((x) => {
            const [before, after] = x.zh.split(/\[.+?\]/) as [string, string];
            return { word: words.find((w) => w.hz === x.w)!, before, after, vi: x.vi, gloss: x.gloss, also: SAME[x.w] };
          }),
        };
      }),
      { id: 'q', name: 'Dạng đề thi', title: 'Dạng đề CSCA', questions: questions(s) },
    ],
  })),
  test: {
    name: 'Đề nâng cao',
    minutes: chinese.test.minutes,
    note: 'Bằng nửa đề thật (80 câu, 90 phút), đủ sáu dạng bài.',
    sections: chinese.test.sections.map((s) => ({ title: s.vi, zh: s.zh, tip: s.tip, questions: questions(s) })),
  },
};

const MATH: SubjectContent = {
  id: 'toan',
  slug: 'toan',
  name: 'Toán bằng tiếng Trung',
  zh: '数学',
  pdf: '/csca/CSCA-Toan-tieng-Trung.pdf',
  stages: math.stages.map((s) => {
    const words = s.words.map((w): CscaWord => ({ ...w, id: wordId('toan', w.hz), subject: 'toan', stage: s.n }));
    return {
      n: s.n,
      title: s.title,
      zh: s.zh,
      formulas: s.formulas,
      parts: [
        { id: 'w1', name: '10 thuật ngữ và công thức', title: s.title, words, rows: shuffle(words, 40 + s.n).map((word) => ({ word, before: '', after: word.vi, gloss: [] })) },
        { id: 'q', name: 'Trắc nghiệm', title: 'Trắc nghiệm đề tiếng Trung', questions: questions(s) },
      ],
    };
  }),
  test: { name: 'Đề thi thử', minutes: math.test.minutes, note: 'Đúng số câu và thời gian của đề thật. Không dùng máy tính cầm tay.', sections: [{ title: 'Đề thi thử', zh: '数学模拟试卷', questions: questions(math.test) }] },
};
export const ANGLES = math.angles;
export const NUMBERS = math.numbers;

export const SUBJECTS = [ZH, MATH];
export const subjectBySlug = (slug: string | undefined) => SUBJECTS.find((s) => s.slug === slug);
export const testQuestions = (s: SubjectContent) => s.test.sections.flatMap((x) => x.questions);

export const WORDS: CscaWord[] = SUBJECTS.flatMap((s) => s.stages.flatMap((t) => t.parts.flatMap((p) => p.words ?? [])));
const BY_ID = new Map(WORDS.map((w) => [w.id, w]));
export const wordById = (id: string) => BY_ID.get(id);
const QUESTIONS = new Map(SUBJECTS.flatMap((s) => [...s.stages.flatMap((t) => t.parts.flatMap((p) => p.questions ?? [])), ...testQuestions(s)]).map((q) => [q.id, q]));
export const questionById = (id: string) => QUESTIONS.get(id);

const ROWS = new Map(SUBJECTS.flatMap((s) => s.stages.flatMap((t) => t.parts.flatMap((p) => (p.rows ?? []).map((r) => [r.word.id, { row: r, mates: p.words! }] as const)))));

/** The three steps of a review: characters → meaning, the word into its sentence, meaning → type the characters. */
export type ReviewQuestion =
  | { kind: 'meaning'; word: CscaWord; options: string[]; answer: string }
  | { kind: 'gap'; word: CscaWord; before: string; after: string; vi?: string; options: string[]; answer: string }
  | { kind: 'type'; word: CscaWord };

export function reviewQuestions(words: CscaWord[], seed: number): ReviewQuestion[] {
  const meaning = words.map((word, i): ReviewQuestion => {
    const pool = shuffle(WORDS.filter((w) => w.subject === word.subject && w.vi !== word.vi), seed + i);
    const alike = [...pool.filter((w) => w.pos === word.pos && Math.abs(w.stage - word.stage) < 4), ...pool];
    return { kind: 'meaning', word, answer: word.vi, options: shuffle([word.vi, ...new Set(alike.map((w) => w.vi))].slice(0, 4), seed + i + 7) };
  });
  const gap = words.flatMap((word, i): ReviewQuestion[] => {
    const { row, mates } = ROWS.get(word.id)!;
    // the box of ten was written so that only one word fits; maths terms use their phrase from the paper, with its translation
    const at = word.subject === 'toan' ? word.zh.indexOf(word.hz) : 0;
    if (at < 0) return [];
    const [before, after] = word.subject === 'toan' ? [word.zh.slice(0, at), word.zh.slice(at + word.hz.length)] : [row.before, row.after];
    const others = shuffle(mates.filter((w) => w.id !== word.id && w.hz !== row.also), seed + i + 13).slice(0, 3);
    return [{ kind: 'gap', word, before, after, ...(word.subject === 'toan' ? { vi: word.ex } : {}), answer: word.hz, options: shuffle([word.hz, ...others.map((w) => w.hz)], seed + i + 17) }];
  });
  return [...shuffle(meaning, seed + 1), ...shuffle(gap, seed + 2), ...shuffle(words.map((word): ReviewQuestion => ({ kind: 'type', word })), seed + 3)];
}

const clean = (s: string) => s.normalize('NFKC').replace(/[\s，。、！？,.!?'"]/g, '').toLowerCase();
/** A word typed from its meaning; another CSCA word with the very same meaning is right too. */
export const typedRight = (word: CscaWord, typed: string) =>
  clean(typed) === clean(word.hz) || WORDS.some((w) => w.subject === word.subject && w.vi === word.vi && clean(w.hz) === clean(typed));
