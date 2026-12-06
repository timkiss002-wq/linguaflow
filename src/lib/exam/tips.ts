import tipsJson from '../../../content/exam/writing-tips.json';
import type { SpeakLine } from '@/lib/speaking';

/**
 * Seven Writing tips for the centre test (19/12), each with an honest note on where it stops working, and 105 short
 * drills (15 per tip, mixed): rewrite a sentence (passive, nominalisation, paraphrase by structure) or translate a
 * model sentence (hypothetical example, counter-argument, trend verbs, approximate figures).
 * 07 → 18/12: 9 new drills a day in order, plus up to 3 drills that were wrong on an earlier day.
 */
export interface WritingTip {
  id: string;
  name: string;
  rule: string;
  note: string;
}
export interface TipDrill {
  id: string;
  tip: string;
  prompt: string;
  en: string[];
}
const data = tipsJson as { tips: WritingTip[]; drills: TipDrill[] };
export const TIPS = data.tips;
export const DRILLS = data.drills;
export const tipById = (id: string) => TIPS.find((t) => t.id === id);

export const TIPS_FROM = '2026-12-07';
export const TIPS_TO = '2026-12-18';
export const TIPS_PER_DAY = 9;
export const TIPS_REDO = 3;

const dayIndex = (date: string) => Math.round((Date.parse(`${date}T12:00:00`) - Date.parse(`${TIPS_FROM}T12:00:00`)) / 86_400_000);
export const tipsDay = (date: string) => date >= TIPS_FROM && date <= TIPS_TO;

/** The new drills of a day (the last day also takes whatever is left). */
export function newDrills(date: string): TipDrill[] {
  if (!tipsDay(date)) return [];
  const i = dayIndex(date);
  const last = date === TIPS_TO;
  return DRILLS.slice(i * TIPS_PER_DAY, last ? undefined : (i + 1) * TIPS_PER_DAY);
}

const KEY = 'exam-tips:wrong:v1';
function readWrong(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}
export function recordTips(ids: string[], wrongIds: string[], date: string) {
  const w = readWrong();
  for (const id of ids) {
    if (wrongIds.includes(id)) w[id] = date;
    else delete w[id];
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(w));
  } catch {
    /* private mode */
  }
}

/** Today's set: earlier mistakes first (oldest first, at most 3), then the new drills. */
export function drillsFor(date: string, wrong: Record<string, string> = readWrong()): TipDrill[] {
  const fresh = newDrills(date);
  const redo = Object.entries(wrong)
    .filter(([id, d]) => d < date && !fresh.some((x) => x.id === id))
    .sort((a, b) => a[1].localeCompare(b[1]))
    .slice(0, TIPS_REDO)
    .map(([id]) => DRILLS.find((x) => x.id === id))
    .filter((x): x is TipDrill => !!x);
  return [...redo, ...fresh];
}

export const asLine = (d: TipDrill): SpeakLine => ({ en: d.en, vi: d.prompt } as SpeakLine);
