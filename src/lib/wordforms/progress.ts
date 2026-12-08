import { FORM_POS, type Family, type FormPos } from '.';

/** Result of the last review of each family, kept in this browser. */
export interface FamilyProgress {
  /** every box and the sentence were right on the first try */
  correct: boolean;
  rounds: number;
  last: string;
}
export type ProgressMap = Record<string, FamilyProgress>;

const KEY = 'wordfamily:v1';
export function readProgress(): ProgressMap {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as ProgressMap;
  } catch {
    return {};
  }
}
export function saveResult(id: string, correct: boolean, now = new Date()) {
  const all = readProgress();
  all[id] = { correct, rounds: (all[id]?.rounds ?? 0) + 1, last: now.toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}

export const formsOf = (f: Family, pos: FormPos) => f.members.filter((m) => m.pos === pos).map((m) => m.word);
/** The word shown as given: the head word of the family. */
export const headOf = (f: Family) => f.members.find((m) => m.word === f.id) ?? f.members[0]!;
/** Boxes to fill: every part of speech the family has, except the cell holding the given word. */
export function blankPos(f: Family): FormPos[] {
  const head = headOf(f);
  return FORM_POS.filter((p) => formsOf(f, p).length > 0 && p !== head.pos);
}
export const matches = (accepted: string[], typed: string) => accepted.some((a) => a.toLowerCase() === typed.trim().toLowerCase().replace(/\s+/g, ' '));

/** Next families to review: wrong last time, then never reviewed, then the longest ago. */
export function nextRound(families: Family[], progress: ProgressMap, size = 10): Family[] {
  const rank = (f: Family) => (progress[f.id] ? (progress[f.id]!.correct ? 2 : 0) : 1);
  return [...families].sort((a, b) => rank(a) - rank(b) || (progress[a.id]?.last ?? '').localeCompare(progress[b.id]?.last ?? '')).slice(0, size);
}
