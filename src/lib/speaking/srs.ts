/**
 * Spaced review of Speaking answers, kept in this browser. An answer learned (its 3 steps done) on day L comes back on
 * L+1, L+3, L+7 and L+14; each review moves it one stage on. Sentences answered wrong on the first try are logged
 * with their date, for the review and for the weekend review of the week's mistakes.
 * No imports from the path or the exercises, so the path's progress can read it.
 */

export const INTERVALS = [1, 3, 7, 14];

interface SectionState {
  learned: string;
  stage: number;
  last?: string;
}
interface Store {
  sections: Record<string, SectionState>;
  /** section key → line index → date of the first wrong answer (removed once right again) */
  wrong: Record<string, Record<number, string>>;
}
const KEY = 'speaking:srs:v1';
function read(): Store {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>;
    return { sections: v.sections ?? {}, wrong: v.wrong ?? {} };
  } catch {
    return { sections: {}, wrong: {} };
  }
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const learnedOn = (key: string) => read().sections[key]?.learned;

/** The first time all 3 steps of an answer are done. */
export function markLearned(key: string, date: string) {
  const s = read();
  if (s.sections[key]) return;
  s.sections[key] = { learned: date, stage: 0 };
  write(s);
}

export function nextReview(key: string): string | undefined {
  const st = read().sections[key];
  if (!st || st.stage >= INTERVALS.length) return undefined;
  return addDays(st.learned, INTERVALS[st.stage]!);
}

/** Answers due for review on `date` (oldest due first). */
export function dueOn(date: string): string[] {
  return Object.keys(read().sections)
    .map((k) => ({ k, at: nextReview(k) }))
    .filter((x): x is { k: string; at: string } => Boolean(x.at) && x.at! <= date)
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((x) => x.k);
}

export function markReviewed(key: string, date: string) {
  const s = read();
  const st = s.sections[key];
  if (!st || st.stage >= INTERVALS.length) return;
  s.sections[key] = { ...st, stage: st.stage + 1, last: date };
  write(s);
}
export const stageOf = (key: string) => read().sections[key]?.stage ?? 0;

export function recordWrong(key: string, lines: number[], date: string) {
  if (!lines.length) return;
  const s = read();
  const w = { ...(s.wrong[key] ?? {}) };
  for (const i of lines) w[i] ??= date;
  s.wrong[key] = w;
  write(s);
}
export function clearWrong(key: string, lines: number[]) {
  const s = read();
  const w = { ...(s.wrong[key] ?? {}) };
  for (const i of lines) delete w[i];
  s.wrong[key] = w;
  write(s);
}
export const wrongLines = (key: string) =>
  Object.keys(read().wrong[key] ?? {})
    .map(Number)
    .sort((a, b) => a - b);
/** Sentences first answered wrong on one of `days`. */
export function wrongOnDays(days: string[]): { key: string; i: number }[] {
  const set = new Set(days);
  return Object.entries(read().wrong).flatMap(([key, lines]) =>
    Object.entries(lines)
      .filter(([, d]) => set.has(d))
      .map(([i]) => ({ key, i: Number(i) })),
  );
}
