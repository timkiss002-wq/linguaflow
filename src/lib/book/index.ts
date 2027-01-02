import mock from '../../../content/book/mock.json';
import progress from '../../../content/book/progress.json';
import u1 from '../../../content/book/unit-1.json';
import u2 from '../../../content/book/unit-2.json';
import u3 from '../../../content/book/unit-3.json';
import u4 from '../../../content/book/unit-4.json';
import u5 from '../../../content/book/unit-5.json';
import u6 from '../../../content/book/unit-6.json';
import u7 from '../../../content/book/unit-7.json';
import u8 from '../../../content/book/unit-8.json';
import { normalise } from '@/lib/gapfill';
import type { Checked } from '@/lib/grammar/drills';
import { checkWrite } from '@/lib/practice/items';

/**
 * The exercises of the learner's own coursebook, "IELTS Academic: Foundation to Band 7.0" (PDF, 02/01/2027), to be done in the
 * app with the same numbers as on paper. Answers, reasons and model answers come right after each exercise. The reading
 * passages open in the Reading section (content/ielts-tests/book-units.json and reading-3.json).
 */

/* ---------- content ---------- */

/** Text with light marks: **bold**, *italic*, <u>underlined</u>; a new line starts a new line. */
export type Rich = string;
export type Block =
  | { t: 'p' | 'h'; x: Rich }
  | { t: 'ul' | 'ol'; x: Rich[] }
  | { t: 'model' | 'note' | 'warn'; title?: string; b: Block[] }
  | { t: 'table'; head: Rich[]; rows: Rich[][] }
  | { t: 'fig'; src: string; alt: string };

interface PartBase {
  /** instruction of this part, when the exercise has several */
  ask?: string;
  figure?: Block;
}
export interface ChoicePart extends PartBase {
  kind: 'choice';
  /** long options, one under the other */
  stack?: boolean;
  items: { n: string; q: Rich; o: string[]; a: number; w?: Rich }[];
}
/** One answer per item, typed where "___" stands, or under the text when there is no single gap. */
export interface GapPart extends PartBase {
  kind: 'gap';
  bank?: string[];
  items: { n: string; q: Rich; a: string[]; w?: Rich }[];
}
/** A text or a table with numbered gaps: "{3}". */
export interface ClozePart extends PartBase {
  kind: 'cloze';
  bank?: string[];
  /** the same few answers for every gap: chosen, not typed */
  options?: string[];
  text?: string[];
  table?: { head: Rich[]; rows: Rich[][] };
  items: { n: string; a: string[]; w?: Rich }[];
}
/** Find the mistakes: "[wrong>right/also right]". With {braces} only those parts can be pressed, else every word. */
export interface SpotPart extends PartBase {
  kind: 'spot';
  items: { n: string; text: string; w: Rich[] }[];
}
/** A whole sentence. */
export interface WritePart extends PartBase {
  kind: 'write';
  /** the sentence given has a mistake and is corrected in place */
  fix?: boolean;
  items: { n: string; q: Rich; start?: string; use?: string; a: string[]; w?: Rich; punct?: boolean }[];
}
export interface MatchPart extends PartBase {
  kind: 'match';
  options: [string, string][];
  items: { n: string; q: Rich; a: string; w?: Rich }[];
}
/** Free writing or speaking notes; the learner compares with a model. */
export interface OpenPart extends PartBase {
  kind: 'open';
  items: { n?: string; q: Rich; hint?: Rich; rows?: number; words?: [number, number] }[];
  model?: Block[];
}
export type Part = ChoicePart | GapPart | ClozePart | SpotPart | WritePart | MatchPart | OpenPart;

export type SkillId = 'grammar' | 'vocab' | 'paraphrase' | 'reading' | 'writing' | 'speaking';
export const SKILLS: { id: SkillId; name: string }[] = [
  { id: 'grammar', name: 'Ngữ pháp' },
  { id: 'vocab', name: 'Từ vựng, dạng từ' },
  { id: 'paraphrase', name: 'Paraphrase' },
  { id: 'reading', name: 'Reading' },
  { id: 'writing', name: 'Writing' },
  { id: 'speaking', name: 'Speaking' },
];

export interface Exercise {
  /** the number in the book: "1.5", "P2", "T4" */
  id: string;
  title: string;
  kind: string;
  skill: SkillId;
  minutes: number;
  level?: number;
  /** one of the exercises the learner sent herself */
  own?: boolean;
  /** structures it trains (lib/grammar/structures) */
  structures?: string[];
  ask?: string;
  intro?: Block[];
  parts?: Part[];
  /** shown with the answers */
  after?: Block[];
  /** a reading passage: where it opens */
  reading?: { test: string; part: string };
}
export interface Unit {
  id: string;
  name: string;
  title: string;
  exercises: Exercise[];
}

/** In the order of the book: the progress test comes after Unit 4. */
export const UNITS = [u1, u2, u3, u4, progress, u5, u6, u7, u8, mock] as unknown as Unit[];
export const EXERCISES = UNITS.flatMap((u) => u.exercises);
export const exerciseById = (id: string | undefined) => EXERCISES.find((e) => e.id === id);
export const unitOf = (id: string) => UNITS.find((u) => u.exercises.some((e) => e.id === id))!;
export const exercisesFor = (structure: string) => EXERCISES.filter((e) => e.structures?.includes(structure));

export const hrefOf = (e: Exercise) => (e.reading ? `/ielts/${e.reading.test}?parts=${e.reading.part}&mode=practice` : `/grammar/sach/${e.id}`);
/** Key of the best score (lib/practice/results). */
export const bookTask = (id: string) => `sach:${id}`;

/* ---------- finding mistakes ---------- */

export interface Token {
  i: number;
  text: string;
  /** punctuation and space that follow the word */
  after: string;
  /** can be pressed */
  pick: boolean;
  /** which mistake of the text it belongs to */
  mark?: number;
  br?: boolean;
}
export interface SpotText {
  tokens: Token[];
  marks: { wrong: string; right: string[] }[];
}

/** Cuts a text with mistakes into what can be pressed: every word, or only the parts in {braces}. */
export function spotText(text: string): SpotText {
  const tokens: Token[] = [];
  const marks: SpotText['marks'] = [];
  const push = (t: Omit<Token, 'i'>) => tokens.push({ i: tokens.length, ...t });
  const words = (s: string, pick: boolean, mark?: number) => {
    for (const [m, word] of s.matchAll(/\n|[^\S\n]+|([\p{L}\p{N}'’%–-]+)|[^\s\p{L}\p{N}'’%–-]+/gu)) {
      const last = tokens.at(-1);
      if (m === '\n') push({ text: '', after: '', pick: false, br: true });
      else if (word) push({ text: word, after: '', pick, ...(mark === undefined ? {} : { mark }) });
      // a space or a comma belongs to the word before it; an opening quote or bracket stands on its own
      else if (last && !last.br && (!m.trim() || !last.after.endsWith(' '))) last.after += m.trim() ? m : ' ';
      else if (m.trim()) push({ text: m, after: '', pick: false });
    }
  };
  const mistake = (s: string) => {
    const [wrong, right] = s.slice(1, -1).split('>') as [string, string];
    marks.push({ wrong, right: right.split('/') });
    return wrong;
  };
  if (text.includes('{'))
    for (const p of text.split(/(\{[^}]+\})/)) {
      if (!p.startsWith('{')) words(p, false);
      else {
        const inner = p.slice(1, -1);
        const bad = inner.startsWith('[');
        const shown = bad ? mistake(inner) : inner;
        push({ text: shown, after: '', pick: true, ...(bad ? { mark: marks.length - 1 } : {}) });
      }
    }
  else
    for (const p of text.split(/(\[[^\]]+\])/)) {
      if (!p.startsWith('[')) words(p, true);
      else {
        const shown = mistake(p);
        words(shown, true, marks.length - 1);
      }
    }
  return { tokens, marks };
}

/* ---------- checking ---------- */

/** What was typed or chosen, by field. */
export type Answers = Record<string, string>;
export interface Mark {
  key: string;
  ok: boolean;
  /** sentences: how the answer differs from the closest accepted one */
  checked?: Checked;
}

const flat = (s: string) => normalise(s.normalize('NFKD').replace(/\p{M}/gu, '')).replace(/[-–—]/g, ' ').replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
/** Same words: capitals, accents, hyphens, the full stop and short forms (don't / do not) don't count. */
export const sameAnswer = (typed: string, accepted: string[]) => {
  const mine = flat(typed);
  return mine !== '' && accepted.some((a) => flat(a) === mine);
};

/** A typed sentence; the words already printed in front of the box need not be typed again. */
export const checkSentence = (item: WritePart['items'][number], typed: string): Checked =>
  checkWrite({ key: '', prompt: item.q, en: item.a, start: item.start, inflection: true, punctuation: item.punct }, typed, false);

export const fieldOf = (part: number, item: string, token?: number) => (token === undefined ? `${part}.${item}` : `${part}.${item}.${token}`);

/** The marks of one part, one per answer (one per mistake when finding mistakes). Open parts have none. */
export function marksOf(part: Part, p: number, answers: Answers): Mark[] {
  switch (part.kind) {
    case 'choice':
      return part.items.map((x) => ({ key: fieldOf(p, x.n), ok: answers[fieldOf(p, x.n)] === String(x.a) }));
    case 'match':
      return part.items.map((x) => ({ key: fieldOf(p, x.n), ok: answers[fieldOf(p, x.n)] === x.a }));
    case 'gap':
      return part.items.map((x) => ({ key: fieldOf(p, x.n), ok: sameAnswer(answers[fieldOf(p, x.n)] ?? '', x.a) }));
    case 'cloze':
      return part.items.map((x) => {
        const mine = answers[fieldOf(p, x.n)] ?? '';
        return { key: fieldOf(p, x.n), ok: part.options ? x.a.includes(mine) : sameAnswer(mine, x.a) };
      });
    case 'write':
      return part.items.map((x) => {
        const mine = answers[fieldOf(p, x.n)] ?? '';
        if (!mine.trim()) return { key: fieldOf(p, x.n), ok: false };
        const checked = checkSentence(x, mine);
        return { key: fieldOf(p, x.n), ok: checked.verdict !== 'wrong', checked };
      });
    case 'spot':
      return part.items.flatMap((x) => {
        const { tokens, marks } = spotText(x.text);
        return marks.map((m, k) => {
          const mine = tokens.filter((t) => t.mark === k).map((t) => ({ text: t.text, typed: answers[fieldOf(p, x.n, t.i)]?.trim() }));
          // "an advice": both words can be written again from either one, or only the wrong one ("an" → "some")
          const joined = mine.map((t) => t.typed || t.text).join(' ');
          return { key: `${fieldOf(p, x.n)}#${k}`, ok: mine.some((t) => t.typed) && (sameAnswer(joined, m.right) || mine.some((t) => sameAnswer(t.typed ?? '', m.right))) };
        });
      });
    case 'open':
      return [];
  }
}

/** How many answers the app can mark in an exercise; 0 = only writing or speaking. */
export const answerCount = (e: Exercise) => (e.parts ?? []).reduce((n, part, p) => n + marksOf(part, p, {}).length, 0);

/** "15 câu", "10 chỗ trống" for a text with gaps, "5 lỗi" for a text with several mistakes. */
export function countLabel(e: Exercise): string {
  const n = answerCount(e);
  const parts = (e.parts ?? []).filter((x) => x.kind !== 'open');
  if (parts.length && parts.every((x) => x.kind === 'cloze')) return `${n} chỗ trống`;
  if (parts.length === 1 && parts[0]!.kind === 'spot' && parts[0]!.items.length < n) return `${n} lỗi`;
  return `${n} câu`;
}

/* ---------- what was written, kept so that leaving the page loses nothing ---------- */

export interface Saved {
  answers: Answers;
  /** the first check, which is the score */
  first?: { ok: string[]; total: number };
  /** answers right so far; the others are done again */
  right?: string[];
  /** the answers are on the screen */
  checked?: boolean;
  /** how many times it was checked */
  round?: number;
  /** answers the learner counted as right although they were worded differently */
  accepted?: string[];
  /** open parts whose model was opened */
  seen?: number[];
  at: string;
}
const KEY = 'sach:v1';
type Store = Record<string, Saved>;
const readAll = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
};
export const readSaved = (id: string): Saved | undefined => readAll()[id];
export function writeSaved(id: string, s: Omit<Saved, 'at'> | undefined) {
  const all = readAll();
  if (s) all[id] = { ...s, at: new Date().toISOString() };
  // emptied, not removed: a removed one would come back from the copy in the account
  else all[id] = { answers: {}, at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}
