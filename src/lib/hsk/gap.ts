import { nextCard, type Card } from '@/lib/gapfill';
import { shuffle } from './session';
import type { HskBook, HskWord } from './words';

/**
 * "Đục lỗ" (/zh/duc-lo): Chinese sentences with 2–3 words taken out, to be dragged back in.
 *
 * A sentence and its box use only words the learner knew before and words of the road (content/zh/hsk3–6.json). It opens once
 * every word of the road in it has been learnt (`need`), so the learner never meets a word they do not know. Sentences are shown
 * by the stage of the road that opens them. They are written in content/zh/gap.txt; scripts/build-zh-gap.ts and gap.test.ts check
 * these rules.
 *
 * A day has 3 sentences, fixed when it is first opened: those that were wrong come back the next day, at most one that was
 * right and is due again (after 2, 4, 7, 15, 30 days, as in the English exercise), and new ones, the words learnt last first.
 */

export interface GapItem {
  /** g2-014: block 2 of gap.txt, sentence 14. The learner's results refer to it */
  id: string;
  /** the sentence; the words in brackets are the gaps */
  zh: string;
  py: string;
  vi: string;
  /** other learnt words in the box; none of them fits a gap */
  more: string[];
  /** ids of the words of the road that must be learnt first, in order; none: open from the start */
  need: string[];
}

export const PER_DAY = 3;

let items: Promise<GapItem[]> | null = null;
/** The sentences (≈ 270 KB of JSON, loaded only on the pages that show them). */
export function loadGap(): Promise<GapItem[]> {
  items ??= import('../../../content/zh/gap.json').then((m) => (m.default as { items: GapItem[] }).items);
  return items;
}

export type Piece = { t: 'txt'; v: string } | { t: 'gap'; n: number; w: string };
export function piecesOf(it: Pick<GapItem, 'zh'>): Piece[] {
  let n = 0;
  return it.zh
    .split(/(\[[^\]]+\])/)
    .filter(Boolean)
    .map((p) => (p.startsWith('[') ? { t: 'gap', n: ++n, w: p.slice(1, -1) } : { t: 'txt', v: p }));
}
export const answersOf = (it: Pick<GapItem, 'zh'>) => piecesOf(it).flatMap((p) => (p.t === 'gap' ? [p.w] : []));
export const textOf = (it: Pick<GapItem, 'zh'>) => it.zh.replace(/[[\]]/g, '');

/** The words to choose from, in an order that says nothing and stays the same for a sentence on a day. */
export const boxOf = (it: GapItem, date: string) => shuffle([...answersOf(it), ...it.more], [...`${it.id}${date}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));

/* ---- progress: kept in this browser and copied to the account (lib/sync) ---- */

export interface GapCard extends Card {
  /** when it was answered: of two devices the later answer counts */
  at: string;
}
export interface GapDay {
  ids: string[];
  /** the ones among them seen for the first time */
  fresh: string[];
  /** the first check of each sentence, gap by gap */
  first: Record<string, boolean[]>;
  /** the last answer. Empty while there is none: a day just opened here never replaces one with answers from another device */
  at: string;
}
export interface GapStore {
  cards: Record<string, GapCard>;
  days: Record<string, GapDay>;
}

const KEY = 'zh-gap:v1';
export function readGap(): GapStore {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<GapStore>;
    return { cards: s.cards ?? {}, days: s.days ?? {} };
  } catch {
    return { cards: {}, days: {} };
  }
}
function writeGap(s: GapStore) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

export const isOpen = (it: GapItem, learnt: Set<string>) => it.need.every((id) => learnt.has(id));
const lastWord = (it: GapItem) => it.need[it.need.length - 1] ?? '';

/** `n` sentences for a day, without those it already has (pure, so it can be tested). */
export function choose(all: GapItem[], learnt: Set<string>, s: GapStore, date: string, n = PER_DAY): string[] {
  const have = new Set(s.days[date]?.ids);
  const open = all.filter((it) => !have.has(it.id) && isOpen(it, learnt));
  const card = (it: GapItem) => s.cards[it.id];
  // wrong last time first, then the least known, then the longest overdue
  const seen = open.filter(card).sort((a, b) => card(a)!.box - card(b)!.box || card(a)!.due.localeCompare(card(b)!.due) || card(a)!.last.localeCompare(card(b)!.last));
  const due = seen.filter((it) => card(it)!.due <= date);
  const wrong = due.filter((it) => card(it)!.box === 0).length;
  const out = due.slice(0, Math.min(n, Math.max(1, wrong)));

  // new ones: the words learnt last first, and not the same word twice in a day while there is a choice
  const words = new Set(all.filter((it) => have.has(it.id) || out.includes(it)).flatMap(answersOf));
  const fresh = open.filter((it) => !card(it)).sort((a, b) => lastWord(b).localeCompare(lastWord(a)));
  for (const strict of [true, false])
    for (const it of fresh) {
      if (out.length >= n) break;
      if (out.includes(it) || (strict && answersOf(it).some((w) => words.has(w)))) continue;
      out.push(it);
      for (const w of answersOf(it)) words.add(w);
    }

  // everything open has been seen: more practice on the weakest
  for (const it of seen) if (out.length < n && !out.includes(it)) out.push(it);
  return out.map((it) => it.id);
}

const add = (s: GapStore, all: GapItem[], learnt: Set<string>, date: string, at: string): GapDay => {
  const old = s.days[date];
  const ids = choose(all, learnt, s, date);
  const day: GapDay = { ids: [...(old?.ids ?? []), ...ids], fresh: [...(old?.fresh ?? []), ...ids.filter((id) => !s.cards[id])], first: old?.first ?? {}, at };
  writeGap({ ...s, days: { ...s.days, [date]: day } });
  return day;
};

/** The sentences of a day, chosen the first time the day is opened. */
export function openDay(all: GapItem[], learnt: Set<string>, date: string): GapDay {
  const s = readGap();
  const day = s.days[date];
  return day?.ids.length ? day : add(s, all, learnt, date, '');
}

/** 3 more sentences on the same day. */
export const moreToday = (all: GapItem[], learnt: Set<string>, date: string): GapDay => add(readGap(), all, learnt, date, new Date().toISOString());

/** The first check of a sentence on a day: it counts as right when every gap was right. */
export function recordGap(id: string, first: boolean[], date: string): GapDay | undefined {
  const s = readGap();
  const day = s.days[date];
  if (!day || day.first[id]) return day;
  const at = new Date().toISOString();
  const next: GapDay = { ...day, first: { ...day.first, [id]: first }, at };
  writeGap({ cards: { ...s.cards, [id]: { ...nextCard(s.cards[id], first.every(Boolean), date), at } }, days: { ...s.days, [date]: next } });
  return next;
}

/** Today's task: the day's first 3 sentences (extra ones do not count). */
export function gapToday(date: string, s = readGap()) {
  const day = s.days[date];
  const ids = day?.ids.slice(0, PER_DAY) ?? [];
  const done = ids.filter((id) => day!.first[id]).length;
  return { done, total: ids.length || PER_DAY, finished: ids.length > 0 && done === ids.length };
}

/** The sentences opened by one stage of the road; stage 0: those made only of words known before. */
export interface GapGroup {
  stage: number;
  title: string;
  words: HskWord[];
}
export const groupsOf = (book: HskBook): GapGroup[] => [
  { stage: 0, title: 'Từ đã biết', words: [] },
  ...book.stages.map((s) => ({ stage: s.n, title: s.title, words: s.lessons.flatMap((l) => l.words) })),
];
/** The stage of the last word a sentence needs. */
export function stageOf(it: Pick<GapItem, 'need'>, book: HskBook): number {
  const lesson = book.byId.get(it.need.at(-1) ?? '')?.lesson;
  return lesson ? book.stages.find((s) => s.lessons.at(-1)!.n >= lesson)!.n : 0;
}

/** Numbers of each group that has sentences, for the overview. */
export function groupStats(all: GapItem[], book: HskBook, learnt: Set<string>, s: GapStore, date: string) {
  const byStage = new Map<number, GapItem[]>();
  for (const it of all) {
    const stage = stageOf(it, book);
    byStage.set(stage, [...(byStage.get(stage) ?? []), it]);
  }
  return groupsOf(book).flatMap((group) => {
    const list = byStage.get(group.stage);
    if (!list) return [];
    const open = list.filter((it) => isOpen(it, learnt));
    const cards = list.flatMap((it) => s.cards[it.id] ?? []);
    const right = cards.filter((c) => c.box > 0).length;
    return [{ ...group, items: list, total: list.length, open: open.length, seen: cards.length, right, wrong: cards.length - right, due: open.filter((it) => (s.cards[it.id]?.due ?? '9') <= date).length }];
  });
}
