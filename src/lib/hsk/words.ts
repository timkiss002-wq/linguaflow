import type { Pos } from '@/lib/vocab/pos';

/**
 * The words of the HSK 3.0 exam up to HSK6 (syllabus of November 2025, in use since December 2026), as the learner's road:
 * lessons of 10 words about one topic, in the order they are learnt. content/zh/hsk3.json holds what was still missing of
 * HSK 1–3, then hsk4.json, hsk5.json and hsk6.json. Words of a level the learner knew before are only listed (`known`), not taught.
 *
 * Each word has two example sentences that use only known words, words before it on the road and the word itself — see
 * need.ts and need.test.ts. HSK6 words have no reading question or gap-fill sentence yet: step 2 of the review uses their examples instead.
 */

export type HskLevel = 3 | 4 | 5 | 6;
export const LEVELS: HskLevel[] = [3, 4, 5, 6];

/** A word outside the learner's list, explained where it appears: 上海（Shànghǎi – Thượng Hải）. */
export interface ExampleNote {
  w: string;
  py: string;
  vi: string;
}

export interface HskExample {
  zh: string;
  vi: string;
  notes?: ExampleNote[];
}

interface WordEntry {
  /** characters to type */
  hz: string;
  py: string;
  vi: string;
  pos: Pos;
  ex: HskExample[];
}
export interface HskWord extends WordEntry {
  /** h4-0001: level + place on that level's road. Ids are never stored: the notebook goes by characters */
  id: string;
  /** number of its lesson, counted over the whole road */
  lesson: number;
}

export interface Lesson {
  n: number;
  level: HskLevel;
  topic: string;
  words: HskWord[];
}

/** A stretch of about 11 lessons; the gap-fill sentences are grouped by them. */
export interface Stage {
  n: number;
  level: HskLevel;
  /** 'HSK4 · phần 2' */
  title: string;
  lessons: Lesson[];
}

export interface Gloss {
  py: string;
  vi: string;
}
export interface KnownWord extends Gloss {
  hz: string;
}
type Row = [hz: string, py: string, vi: string];

/** content/zh/hsk{3,4,5,6}.json */
export interface LevelFile {
  level: HskLevel;
  lessons: { topic: string; words: WordEntry[] }[];
  known: Row[];
}
/** content/zh/extra.json: what is left of the list the site had before (words in gap-fill boxes, examples saved in the notebook). */
export interface ExtraFile {
  words: Row[];
  examples: HskExample[];
}

export interface HskBook {
  /** every word to learn, in the order of the road */
  all: HskWord[];
  lessons: Lesson[];
  stages: Stage[];
  byId: Map<string, HskWord>;
  idOf: Map<string, string>;
  /** the words of each level the learner knew before (level 3: HSK 1–3) */
  known: Record<HskLevel, KnownWord[]>;
  /** pinyin and meaning of every word above */
  glosses: Map<string, Gloss>;
  /** example sentence → the example with its translation */
  examples: Map<string, HskExample>;
}

export const levelOf = (id: string): HskLevel => Number(id[1]) as HskLevel;

const STAGE = 11;
/** 13 lessons → [13], 55 → 5 × 11: a rest of a few lessons joins the stage before it. */
function stagesOf(lessons: Lesson[]): Stage[] {
  const out: Stage[] = [];
  for (const level of LEVELS) {
    const mine = lessons.filter((l) => l.level === level);
    const count = Math.max(1, Math.round(mine.length / STAGE));
    for (let i = 0; i < count && mine.length; i++)
      out.push({ n: out.length + 1, level, title: count > 1 ? `HSK${level} · phần ${i + 1}` : `HSK${level}`, lessons: mine.slice(i * STAGE, i === count - 1 ? undefined : (i + 1) * STAGE) });
  }
  return out;
}

export function makeBook(files: LevelFile[], extra: ExtraFile = { words: [], examples: [] }): HskBook {
  const lessons: Lesson[] = [];
  for (const f of files) {
    let place = 0;
    for (const { topic, words } of f.lessons) {
      const n = lessons.length + 1;
      lessons.push({ n, level: f.level, topic, words: words.map((w) => ({ ...w, id: `h${f.level}-${String(++place).padStart(4, '0')}`, lesson: n })) });
    }
  }
  const all = lessons.flatMap((l) => l.words);
  const listed = (rows: Row[]): KnownWord[] => rows.map(([hz, py, vi]) => ({ hz, py, vi }));
  const known = Object.fromEntries(LEVELS.map((l) => [l, listed(files.find((f) => f.level === l)?.known ?? [])])) as HskBook['known'];
  return {
    all,
    lessons,
    stages: stagesOf(lessons),
    byId: new Map(all.map((w) => [w.id, w])),
    idOf: new Map(all.map((w) => [w.hz, w.id])),
    known,
    glosses: new Map([...listed(extra.words), ...LEVELS.flatMap((l) => known[l]), ...all].map((w) => [w.hz, { py: w.py, vi: w.vi }])),
    examples: new Map([...extra.examples, ...all.flatMap((w) => w.ex)].map((e) => [e.zh, e])),
  };
}

let book: Promise<HskBook> | null = null;

/** The whole road (≈ 1.2 MB of JSON, 0.4 MB compressed, loaded once, only on the Chinese site). */
export function loadBook(): Promise<HskBook> {
  book ??= Promise.all([
    import('../../../content/zh/hsk3.json'),
    import('../../../content/zh/hsk4.json'),
    import('../../../content/zh/hsk5.json'),
    import('../../../content/zh/hsk6.json'),
    import('../../../content/zh/extra.json'),
  ])
    .then(([h3, h4, h5, h6, extra]) => makeBook([h3.default, h4.default, h5.default, h6.default] as unknown as LevelFile[], extra.default as unknown as ExtraFile))
    .catch((e: unknown) => {
      book = null;
      throw e;
    });
  return book;
}
