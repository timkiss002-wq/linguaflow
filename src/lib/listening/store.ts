import { toDate } from '@/lib/roadmap/plan';

/** What was answered in the listening lessons. Kept apart from the lessons themselves, so the plan of the day can read it without loading them. */

export const KEY = 'listening:v1';
interface Try {
  right: boolean;
  /** day of the answer */
  on: string;
  at: string;
}
export interface Store {
  /** the first answer of the latest time each part was heard */
  tries: Record<string, Try>;
  days: Record<string, { items: string[]; at: string }>;
}
export function readStore(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>;
    return { tries: s.tries ?? {}, days: s.days ?? {} };
  } catch {
    return { tries: {}, days: {} };
  }
}
export function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}
export function record(id: string, right: boolean, on: string) {
  const s = readStore();
  write({ ...s, tries: { ...s.tries, [id]: { right, on, at: new Date().toISOString() } } });
}

/** Parts answered wrong the last time, the oldest first. */
export const wrongIds = (s: Store) =>
  Object.entries(s.tries)
    .filter(([, t]) => !t.right)
    .sort(([, a], [, b]) => a.at.localeCompare(b.at))
    .map(([id]) => id);
/** Of those, the ones to hear again on a day: a slip of the same day waits for the next. */
export const dueIds = (s: Store, date: string) => wrongIds(s).filter((id) => s.tries[id]!.on < date);

export const isWeekend = (date: string) => [0, 6].includes(toDate(date).getDay());
export const isAnswered = (s: Store, id: string, date: string) => (s.tries[id]?.on ?? '') >= date;
export function listeningDone(date: string, today: string): boolean {
  if (date > today) return false;
  const s = readStore();
  const day = s.days[date];
  if (!day) return isWeekend(date) && dueIds(s, date).length === 0;
  return day.items.every((id) => isAnswered(s, id, date));
}
