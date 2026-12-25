import { nextCard, type Card } from '@/lib/gapfill';
import type { GrammarPoint, GrammarSentence } from './grammar';
import { shuffle } from './session';

/**
 * "Sắp xếp câu" (/zh/ngu-phap/hom-nay): a grammar point a day, then 5 sentences to put in order.
 *
 * A day is fixed when it is first opened: up to 2 sentences that are due again (wrong ones first), the rest from the next
 * point in the list. A sentence that was wrong comes back the next day, a right one after 2, 4, 7, 15, 30 days. When 3 or
 * more wrong ones are waiting, or every point that is open has been learnt, the day has no new point and only reviews.
 * This file does not import the sentences, so that the home page can show the day without loading them.
 */
export const PER_DAY = 5;
const REVIEW = 2;
/** this many wrong sentences waiting: a day for them alone */
export const TOO_MANY_WRONG = 3;
/** a point opens once this many of its sentences use only learnt words */
const ENOUGH = 3;

export interface ArrangeCard extends Card {
  /** when it was answered: of two devices the later answer counts */
  at: string;
}
export interface ArrangeDay {
  /** the point learnt that day; none on a day of reviews */
  point?: string;
  ids: string[];
  /** the ones among them seen for the first time */
  fresh: string[];
  /** the first check of each sentence */
  first: Record<string, boolean>;
  /** the last answer. Empty while there is none: a day just opened here never replaces one with answers from another device */
  at: string;
}
export interface ArrangeStore {
  cards: Record<string, ArrangeCard>;
  days: Record<string, ArrangeDay>;
}

const KEY = 'zh-arrange:v1';
export function readArrange(): ArrangeStore {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ArrangeStore>;
    return { cards: s.cards ?? {}, days: s.days ?? {} };
  } catch {
    return { cards: {}, days: {} };
  }
}
function write(s: ArrangeStore) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

const openIn = (p: GrammarPoint, learnt: Set<string>) => p.sentences.filter((s) => (s.need ?? []).every((id) => learnt.has(id)));

/** Points learnt: those of the days on which something was answered (a day only opened does not count). */
export const pointsLearnt = (s: ArrangeStore) => new Set(Object.values(s.days).flatMap((d) => (d.point && Object.keys(d.first).length ? [d.point] : [])));

/** The point and sentences of a day (pure, so it can be tested). `extra`: more practice on the same day, never a new point. */
export function choose(points: GrammarPoint[], learnt: Set<string>, s: ArrangeStore, date: string, extra = false): { point?: string; ids: string[] } {
  const have = new Set(s.days[date]?.ids);
  const done = pointsLearnt(s);
  const card = (x: GrammarSentence) => s.cards[x.id];
  const open = points.flatMap((p) => openIn(p, learnt)).filter((x) => !have.has(x.id));
  // wrong last time first, then the least known, then the longest overdue
  const seen = open.filter(card).sort((a, b) => card(a)!.box - card(b)!.box || card(a)!.due.localeCompare(card(b)!.due) || a.id.localeCompare(b.id));
  const due = seen.filter((x) => card(x)!.due <= date);
  const wrong = due.filter((x) => card(x)!.box === 0).length;
  const next = extra || wrong >= TOO_MANY_WRONG ? undefined : points.find((p) => !done.has(p.id) && openIn(p, learnt).length >= ENOUGH);

  // without a new point there is still room for sentences not met yet
  const out = due.slice(0, next ? REVIEW : Math.min(PER_DAY, Math.max(TOO_MANY_WRONG, wrong)));
  const fill = (list: GrammarSentence[]) => {
    for (const x of list) if (out.length < PER_DAY && !out.includes(x)) out.push(x);
  };
  // the new point comes before its reviews, right after the lesson
  if (next) {
    const reviews = out.splice(0);
    out.push(...openIn(next, learnt).filter((x) => !card(x) && !have.has(x.id)).slice(0, PER_DAY - reviews.length), ...reviews);
  }
  // sentences not seen yet of points learnt before, then the weakest
  fill(points.filter((p) => done.has(p.id)).flatMap((p) => openIn(p, learnt)).filter((x) => !card(x) && !have.has(x.id)));
  fill(seen);
  return { ...(next ? { point: next.id } : {}), ids: out.map((x) => x.id) };
}

/** The sentences of a day, chosen the first time the day is opened. */
export function openDay(points: GrammarPoint[], learnt: Set<string>, date: string): ArrangeDay {
  const s = readArrange();
  const old = s.days[date];
  if (old?.ids.length) return old;
  const { point, ids } = choose(points, learnt, s, date);
  const day: ArrangeDay = { ...(point ? { point } : {}), ids, fresh: ids.filter((id) => !s.cards[id]), first: {}, at: '' };
  write({ ...s, days: { ...s.days, [date]: day } });
  return day;
}

/** 5 more sentences on the same day. */
export function moreToday(points: GrammarPoint[], learnt: Set<string>, date: string): ArrangeDay {
  const s = readArrange();
  const old = s.days[date] ?? { ids: [], fresh: [], first: {}, at: '' };
  const { ids } = choose(points, learnt, s, date, true);
  const day: ArrangeDay = { ...old, ids: [...old.ids, ...ids], fresh: [...old.fresh, ...ids.filter((id) => !s.cards[id])], at: new Date().toISOString() };
  write({ ...s, days: { ...s.days, [date]: day } });
  return day;
}

/** The first check of a sentence on a day. */
export function recordArrange(id: string, right: boolean, date: string): ArrangeDay | undefined {
  const s = readArrange();
  const day = s.days[date];
  if (!day || id in day.first) return day;
  const at = new Date().toISOString();
  const next: ArrangeDay = { ...day, first: { ...day.first, [id]: right }, at };
  write({ cards: { ...s.cards, [id]: { ...nextCard(s.cards[id], right, date), at } }, days: { ...s.days, [date]: next } });
  return next;
}

/** Today's task: the day's first 5 sentences (extra ones do not count). */
export function arrangeToday(date: string, s = readArrange()) {
  const day = s.days[date];
  const ids = day?.ids.slice(0, PER_DAY) ?? [];
  const done = ids.filter((id) => id in day!.first).length;
  return { done, total: ids.length || PER_DAY, finished: ids.length > 0 && done === ids.length };
}

/* ---- one sentence ---- */

const han = (s: string) => s.replace(/[\s\p{P}]/gu, '');
type Order = Pick<GrammarSentence, 'zh' | 'parts' | 'alt'>;

export const rightOrder = (s: Order, chosen: string[]) => [s.zh, ...(s.alt ?? [])].some((t) => han(t) === han(chosen.join('')));

/** Pieces in a random order that is not already an answer. */
export function scramble(s: Order, seed: number): string[] {
  for (let k = 0; k < 20; k++) {
    const mixed = shuffle(s.parts, seed + k);
    if (!rightOrder(s, mixed)) return mixed;
  }
  return [...s.parts].reverse();
}

/** Which laid pieces stand in their place, measured against the correct order that is closest. */
export function placesRight(s: Order, chosen: string[]): boolean[] {
  const marks = [s.zh, ...(s.alt ?? [])].map((text) => {
    let at = 0;
    return chosen.map((p) => {
      const ok = han(text).startsWith(han(p), at);
      at += han(p).length;
      return ok;
    });
  });
  const count = (m: boolean[]) => m.filter(Boolean).length;
  return marks.reduce((best, m) => (count(m) > count(best) ? m : best));
}

/** Moves a piece (its number in the box) to a place of the line; it may already be somewhere in it. */
export function insertAt(line: number[], piece: number, at: number): number[] {
  const from = line.indexOf(piece);
  const rest = line.filter((i) => i !== piece);
  const to = from >= 0 && from < at ? at - 1 : at;
  return [...rest.slice(0, to), piece, ...rest.slice(to)];
}
