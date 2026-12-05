import type { WriteItem } from '@/lib/practice/items';
import { readRunRaw } from '@/lib/practice/retry';
import { addDays, toDate } from '@/lib/roadmap/plan';
import { lineItem, runKey } from '@/lib/translate-daily';
import { essayItemByKey, writingRunKey } from '@/lib/writing-daily';

/**
 * Weekend review ("Xem lại lỗi sai trong tuần"): every sentence of the week (Monday–Friday before this Saturday or
 * Sunday) that was wrong on its first try and not redone right since — everyday-dialogue / story translation and the
 * daily Writing translation — to write again until right.
 */

/** Monday to Friday of the week a weekend day closes. */
export function weekdaysBefore(date: string): string[] {
  const back = (toDate(date).getDay() + 6) % 7; // Saturday → 5, Sunday → 6
  const monday = addDays(date, -back);
  return [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
}

const wrongKeys = (runId: string) => {
  const st = readRunRaw(runId);
  return st ? Object.keys(st.first).filter((k) => !st.first[k] && !st.fixed.includes(k)) : [];
};

export function weekMistakeItems(date: string): WriteItem[] {
  const out: WriteItem[] = [];
  const seen = new Set<string>();
  const push = (it: WriteItem | undefined) => {
    if (!it || seen.has(it.key)) return;
    seen.add(it.key);
    // a review: no first-try score, each sentence just has to end up right
    out.push({ ...it, graded: false });
  };
  for (const d of weekdaysBefore(date)) {
    for (const k of wrongKeys(runKey(d, 'dialogue'))) push(lineItem(k));
    for (const k of wrongKeys(runKey(d, 'story'))) push(lineItem(k));
    for (const k of wrongKeys(writingRunKey(d))) push(essayItemByKey(k));
  }
  return out;
}

export const weekReviewRunKey = (date: string) => `week-mistakes:${date}`;
