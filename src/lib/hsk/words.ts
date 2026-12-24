import type { Pos } from '@/lib/vocab/pos';

/**
 * The learner's own HSK word list (sheet "HSK_练习.xlsx": HSK4 from tab 0-HSK3, HSK5, HSK6), in the sheet's order.
 * Built by hand into content/zh/hsk{4,5,6}.json. Each HSK4 word has two example sentences that use only HSK 1–3, the word
 * itself and words learnt before its group (the first 100 words, then 20 at a time) — see need.ts and need.test.ts.
 * HSK5/6 examples are not written yet: those words are practised without the sentence steps.
 */

export type HskLevel = 4 | 5 | 6;
export const LEVELS: HskLevel[] = [4, 5, 6];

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

export interface HskWord {
  /** h4-0001: level + position in the sheet */
  id: string;
  /** characters to type */
  hz: string;
  py: string;
  vi: string;
  /** grammar tag from the sheet, e.g. 助词 for 等（助词） */
  tag?: string;
  /** word type, from content/zh/pos.json */
  pos?: Pos;
  ex: HskExample[];
}

interface LevelFile {
  level: HskLevel;
  words: HskWord[];
}

export const levelOf = (id: string): HskLevel => Number(id[1]) as HskLevel;
/** 1-based position in its level (h4-0201 → 201). */
export const indexOf = (id: string) => Number(id.slice(3));

const loaders: Record<HskLevel, () => Promise<LevelFile>> = {
  4: () => import('../../../content/zh/hsk4.json').then((m) => m.default as LevelFile),
  5: () => import('../../../content/zh/hsk5.json').then((m) => m.default as LevelFile),
  6: () => import('../../../content/zh/hsk6.json').then((m) => m.default as LevelFile),
};

export interface HskBook {
  /** every word, HSK4 → HSK5 → HSK6, in the sheet's order: the order new words are learnt in */
  all: HskWord[];
  byId: Map<string, HskWord>;
  /** the ids of a word by its characters: 81 words are in the lists of two levels */
  idsOf: Map<string, string[]>;
  /** example sentence → the example with its translation */
  examples: Map<string, HskExample>;
  count: Record<HskLevel, number>;
}

let book: Promise<HskBook> | null = null;

/** All three levels with their word types (≈ 500 KB of JSON, loaded once, only on the Chinese site). */
export function loadBook(): Promise<HskBook> {
  book ??= Promise.all([Promise.all(LEVELS.map((l) => loaders[l]())), import('../../../content/zh/pos.json')]).then(([files, types]) =>
    makeBook(withTypes(files.flatMap((f) => f.words), types.default)),
  );
  return book;
}

/** pos.json lists the words of each type: { noun: "爱情 包子 …", verb: "安排 …" }. */
export function withTypes(words: HskWord[], types: Record<string, string>): HskWord[] {
  const typeOf = new Map(Object.entries(types).flatMap(([pos, list]) => (pos.startsWith('$') ? [] : list.split(' ').map((hz) => [hz, pos as Pos] as const))));
  return words.map((w) => ({ ...w, pos: typeOf.get(w.hz) }));
}

export function makeBook(all: HskWord[]): HskBook {
  const count = { 4: 0, 5: 0, 6: 0 } as Record<HskLevel, number>;
  const idsOf = new Map<string, string[]>();
  for (const w of all) {
    count[levelOf(w.id)] += 1;
    idsOf.set(w.hz, [...(idsOf.get(w.hz) ?? []), w.id]);
  }
  return { all, byId: new Map(all.map((w) => [w.id, w])), idsOf, examples: new Map(all.flatMap((w) => w.ex.map((e) => [e.zh, e] as const))), count };
}

/** The first 100 HSK4 words were learnt before the site existed: they start in review, not as new words. */
export const SEEDED = 100;
export const seededIds = (b: HskBook) => b.all.filter((w) => levelOf(w.id) === 4 && indexOf(w.id) <= SEEDED).map((w) => w.id);
