import type { Task } from './plan';

/** A study "part" is a block of this many minutes: the day is read as parts, with a short break between them. */
export const PART_MINUTES = 15;

export interface PartSpan {
  /** 1-based first and last part the task fills */
  from: number;
  to: number;
}

/**
 * Lays the day's tasks one after another on a line of 15-minute parts. A task of 25 minutes fills parts 1–2, the next
 * task of 10 minutes starts inside part 2 (so it shares it) and fills part 2–3, and so on. Tasks of 0 minutes (rest) have no part.
 * Only labels and counts: the tasks, their ids and their progress are untouched.
 */
export function partSpans(tasks: Pick<Task, 'id' | 'minutes'>[]): Map<string, PartSpan> {
  const spans = new Map<string, PartSpan>();
  let used = 0;
  for (const t of tasks) {
    if (t.minutes <= 0) continue;
    spans.set(t.id, { from: Math.floor(used / PART_MINUTES) + 1, to: Math.ceil((used + t.minutes) / PART_MINUTES) });
    used += t.minutes;
  }
  return spans;
}

/** How many 15-minute parts a day takes. */
export const partCount = (tasks: Pick<Task, 'minutes'>[]) => Math.ceil(tasks.reduce((m, t) => m + Math.max(0, t.minutes), 0) / PART_MINUTES);

export const partLabel = (s: PartSpan) => (s.from === s.to ? `phần ${s.from}` : `phần ${s.from}–${s.to}`);
