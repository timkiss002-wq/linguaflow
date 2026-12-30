import gapJson from '../../../content/daily/gapfill.json';
import { addDays } from '@/lib/roadmap/plan';

/**
 * "Câu đục lỗ Writing & Speaking": the daily way to practise Writing, Speaking and grammar together.
 * Each sentence is a Vietnamese sentence and its English version with 2–5 words hidden — collocations, verbs to put in
 * the right form, word forms and the grammar words of the structure. No hints: the answers show only after checking.
 *
 * Grammar structures open one by one, in the order of content/daily/gapfill.txt: a new structure opens on a new day,
 * once every sentence of the one before has been given. Every sentence answered comes back by spaced repetition
 * (wrong → the next day; right → after 2, 4, 7, 15, 30 days), so a structure learned is never left behind.
 */

export type BlankType = 'c' | 'v' | 'f' | 'g';
export interface Blank {
  t: BlankType;
  /** accepted answers; the first is the one shown */
  a: string[];
}
export type Part = string | Blank;
export interface GapItem {
  id: string;
  /** W = Writing, S = Speaking */
  kind: 'W' | 'S';
  vi: string;
  parts: Part[];
}
export interface Structure {
  id: string;
  name: string;
  formulas: string[];
  notes: string[];
  examples: string[];
  items: GapItem[];
}

export const STRUCTURES = (gapJson as { structures: Structure[] }).structures;
const BY_ID = new Map(STRUCTURES.flatMap((s) => s.items.map((it) => [it.id, it] as const)));
const STRUCTURE_OF = new Map(STRUCTURES.flatMap((s) => s.items.map((it) => [it.id, s] as const)));
export const itemById = (id: string) => BY_ID.get(id);
export const structureOf = (id: string) => STRUCTURE_OF.get(id);
export const blanksOf = (it: GapItem) => it.parts.filter((p): p is Blank => typeof p !== 'string');

export const BLANK_LABEL: Record<BlankType, string> = { c: 'Collocation', v: 'Chia động từ', f: 'Word form', g: 'Từ ngữ pháp' };

/** A day has TARGET sentences. */
export const TARGET = 10;
export const MAX = 10;
/** new sentences of a day: at least / at most */
export const MIN_NEW = 5;
export const MAX_NEW = 10;
/** due reviews taken on a study day (the rest of the day is new sentences); a review-only day takes up to MAX */
export const MAX_DUE = 5;
/** days until the next review, by box after the answer (box 0 = wrong) */
export const INTERVALS = [1, 2, 4, 7, 15, 30];

export interface Card {
  box: number;
  due: string;
  last: string;
  seen: number;
  wrong: number;
}
export interface DaySet {
  ids: string[];
  /** sentences new on this day */
  fresh: string[];
  /** structure opened on this day, if any */
  opened?: string;
  review: boolean;
}
export interface Store {
  cards: Record<string, Card>;
  sets: Record<string, DaySet>;
  /** structures opened, in order, with the day each one opened */
  opened: { id: string; date: string }[];
}

const KEY = 'gapfill:v1';
export const empty = (): Store => ({ cards: {}, sets: {}, opened: [] });
export function readStore(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>;
    return { cards: s.cards ?? {}, sets: s.sets ?? {}, opened: s.opened ?? [] };
  } catch {
    return empty();
  }
}
function writeStore(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

/** Sentences given on some day (answered or not): not new any more. */
const givenIds = (s: Store) => new Set(Object.values(s.sets).flatMap((d) => d.fresh));

/** Reviews due on a day, weakest first (wrong last time, then lowest box, then longest overdue). */
export function dueIds(s: Store, date: string, exclude = new Set<string>()): string[] {
  return Object.entries(s.cards)
    .filter(([id, c]) => c.due <= date && !exclude.has(id) && BY_ID.has(id))
    .sort((a, b) => a[1].box - b[1].box || a[1].due.localeCompare(b[1].due) || a[1].last.localeCompare(b[1].last))
    .map(([id]) => id);
}

/** Pure choice of a day's sentences (so it can be tested); returns the set and the store updated with it. */
export function choose(prev: Store, date: string, review: boolean, size = TARGET): { set: DaySet; store: Store } {
  const s: Store = { cards: prev.cards, sets: { ...prev.sets }, opened: [...prev.opened] };
  const given = givenIds(s);
  const due = dueIds(s, date);
  if (review) {
    const set: DaySet = { ids: due.slice(0, MAX), fresh: [], review: true };
    s.sets[date] = set;
    return { set, store: s };
  }
  const reviews = due.slice(0, Math.min(MAX_DUE, Math.ceil(size / 2)));

  // the structure being learned: the last opened; open the next one on a new day once all its sentences were given
  let opened: string | undefined;
  let current = STRUCTURES.find((x) => x.id === s.opened[s.opened.length - 1]?.id);
  const unused = (st: Structure | undefined) => (st ? st.items.filter((it) => !given.has(it.id)) : []);
  if (!current || (unused(current).length === 0 && s.opened[s.opened.length - 1]!.date < date)) {
    const next = STRUCTURES[current ? STRUCTURES.indexOf(current) + 1 : 0];
    if (next) {
      current = next;
      opened = next.id;
      s.opened.push({ id: next.id, date });
    }
  }
  const wantNew = Math.max(Math.min(MIN_NEW, Math.floor(size / 2)), Math.min(MAX_NEW, size - reviews.length));
  const fresh = unused(current)
    .slice(0, wantNew)
    .map((it) => it.id);

  // not enough for the day (a structure finished, or the whole bank given): more practice on the weakest seen sentences
  const ids = [...fresh, ...reviews];
  if (ids.length < size) {
    const taken = new Set(ids);
    const extra = Object.entries(s.cards)
      .filter(([id]) => !taken.has(id) && BY_ID.has(id))
      .sort((a, b) => a[1].box - b[1].box || a[1].last.localeCompare(b[1].last))
      .map(([id]) => id);
    ids.push(...extra.slice(0, size - ids.length));
  }
  const set: DaySet = { ids, fresh, opened, review: false };
  s.sets[date] = set;
  return { set, store: s };
}

/** The sentences of a day, fixed the first time the day is opened. */
export function setFor(date: string, review: boolean, size = TARGET): DaySet {
  const s = readStore();
  const have = s.sets[date];
  if (have) return have;
  const { set, store } = choose(s, date, review, size);
  writeStore(store);
  return set;
}
export const peekSet = (date: string): DaySet | undefined => readStore().sets[date];

/** The spaced-repetition step after the first answer of a sentence on a day. */
export function nextCard(c: Card | undefined, right: boolean, date: string): Card {
  const box = right ? Math.min((c?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  return { box, due: addDays(date, INTERVALS[box]!), last: date, seen: (c?.seen ?? 0) + 1, wrong: (c?.wrong ?? 0) + (right ? 0 : 1) };
}
export function recordAnswer(id: string, right: boolean, date: string) {
  const s = readStore();
  if (s.cards[id]?.last === date) return; // one step a day
  s.cards[id] = nextCard(s.cards[id], right, date);
  writeStore(s);
}

/** Checking an answer: case, spaces, curly quotes, final punctuation and contractions don't matter. */
export function normalise(x: string): string {
  return ` ${x.toLowerCase().replace(/[’‘`]/g, "'")} `
    .replace(/[.,!?;:"]/g, ' ')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bcan not\b/g, 'cannot')
    .replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am')
    .replace(/'re\b/g, ' are')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')
    .replace(/\s+/g, ' ')
    .trim();
}
export const isRight = (b: Blank, typed: string) => {
  const t = normalise(typed);
  return t !== '' && b.a.some((a) => normalise(a) === t);
};

/** The English sentence with the blanks filled by their first answer. */
export const fullSentence = (it: GapItem) => it.parts.map((p) => (typeof p === 'string' ? p : p.a[0])).join('');

/** Progress of one day's run, kept so leaving the page loses nothing. */
export interface Run {
  /** first-try result of each blank, per sentence answered */
  first: Record<string, boolean[]>;
  /** sentences finished in the current round (typed fully right, after fixing any mistake) */
  done: string[];
  /** 1 = all sentences; 2 = only the wrong ones again (when the first try was under 50 %) */
  round: 1 | 2;
  /** round 2 finished */
  redone?: boolean;
}
const runKey = (date: string) => `gapfill:run:${date}`;
export function readRun(date: string): Run {
  try {
    const r = JSON.parse(localStorage.getItem(runKey(date)) ?? 'null') as Run | null;
    if (r) return { first: r.first ?? {}, done: r.done ?? [], round: r.round ?? 1, redone: r.redone };
  } catch {
    /* fall through */
  }
  return { first: {}, done: [], round: 1 };
}
export function writeRun(date: string, r: Run) {
  try {
    localStorage.setItem(runKey(date), JSON.stringify(r));
  } catch {
    /* private mode */
  }
}

/** Sentences with a blank wrong on the first try. */
export const wrongIds = (r: Run) => Object.entries(r.first).filter(([, b]) => b.some((x) => !x)).map(([id]) => id);

export function score(r: Run) {
  const all = Object.values(r.first).flat();
  return { right: all.filter(Boolean).length, total: all.length };
}

/** Per-structure numbers for the overview page. */
export function structureStats(s: Store, date: string) {
  return STRUCTURES.map((st) => {
    const cards = st.items.map((it) => s.cards[it.id]).filter((c): c is Card => !!c);
    const open = s.opened.find((o) => o.id === st.id);
    return {
      structure: st,
      openedOn: open?.date,
      seen: cards.length,
      mastered: cards.filter((c) => c.box >= 3).length,
      due: cards.filter((c) => c.due <= date).length,
      wrong: cards.filter((c) => c.box === 0).length,
    };
  });
}
