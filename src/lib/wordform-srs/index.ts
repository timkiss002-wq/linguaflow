import { nextCard, type Card } from '@/lib/gapfill';
import type { WriteItem } from '@/lib/practice/items';
import { gapItems, writingWeek } from '@/lib/roadmap/writing';

/**
 * Word form tuần: a sentence that was wrong on its FIRST try comes back by spaced repetition, like the gap-fill sentences
 * (wrong → the next day; right → after 2, 4, 7, 15, 30 days; wrong again → back to the next day).
 * A sentence that was right first time is not scheduled at all. Kept in this browser.
 */
export interface WfCard extends Card {
  week: number;
  /** key of the sentence in gapItems(week) */
  key: string;
}

const KEY = 'wordform-srs:v1';
/** sentences taken per review */
export const REVIEW_MAX = 15;

const cardId = (week: number, key: string) => `${week}|${key}`;

export function readCards(): Record<string, WfCard> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, WfCard>;
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}
function writeCards(c: Record<string, WfCard>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* private mode */
  }
}

/** First try of a sentence on `date`: wrong → scheduled (or sent back to tomorrow); right → moves up if it was already scheduled. One step a day. */
export function recordFirstTry(week: number, key: string, right: boolean, date: string) {
  const all = readCards();
  const id = cardId(week, key);
  const have = all[id];
  if (!have && right) return;
  if (have?.last === date) return;
  all[id] = { ...nextCard(have, right, date), week, key };
  writeCards(all);
}

/** Cards due on `date` (or earlier): weakest first, then the longest overdue; only sentences that still exist. */
export function dueCards(date: string, limit = REVIEW_MAX): WfCard[] {
  return Object.values(readCards())
    .filter((c) => c.due <= date && itemOf(c))
    .sort((a, b) => a.box - b.box || a.due.localeCompare(b.due) || a.key.localeCompare(b.key))
    .slice(0, limit);
}

export const dueCount = (date: string) => Object.values(readCards()).filter((c) => c.due <= date && itemOf(c)).length;

function itemOf(c: WfCard): WriteItem | undefined {
  const w = writingWeek(c.week);
  return w ? gapItems(w).find((i) => i.key === c.key) : undefined;
}

/** The sentences to practise for these cards; the key is made unique across weeks. */
export function itemsFor(cards: WfCard[]): (WriteItem & { week: number; origKey: string })[] {
  return cards.flatMap((c) => {
    const it = itemOf(c);
    return it ? [{ ...it, key: cardId(c.week, c.key), week: c.week, origKey: c.key, label: `Tuần ${c.week} · ${it.label}` }] : [];
  });
}
