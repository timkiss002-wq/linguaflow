import data from '../../../content/daily/listening.json';
import timesJson from '../../../content/daily/listening-times.json';
import { toDate } from '@/lib/roadmap/plan';
import { clipName } from '@/lib/speech/clips';

/**
 * Daily listening (31/12/2026): lessons written for this site in the form of IELTS Listening Parts 1–4, cut into short
 * parts like the conversations. Hear one, answer one question, see where the answer was, go on. Half a lesson a day;
 * what was answered wrong comes back the next day.
 */

export interface Line {
  who: string;
  text: string;
}
export type Question = { kind: 'gap'; before: string; after: string; accept: string[] } | { kind: 'choice'; ask: string; options: string[]; right: number };
interface RawSegment {
  lines: Line[];
  q: Question;
  /** the words of the recording that give the answer */
  key: string;
  why: string;
  words: [string, string][];
}
export interface Lesson {
  id: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  intro: string;
  cast: Record<string, string>;
}
export interface Segment extends RawSegment {
  /** `${lesson}|${n}`: what the answers are kept under */
  id: string;
  lesson: Lesson;
  url: string;
  /** when each line starts, in seconds */
  starts: number[];
  length: number;
}
export interface Session {
  id: string;
  lesson: Lesson;
  half: 1 | 2;
  segments: Segment[];
}

const TIMES = timesJson as Record<string, { starts: number[]; length: number }>;
type RawLesson = Lesson & { halves: RawSegment[][] };
export const SESSIONS: Session[] = (data as unknown as { parts: RawLesson[] }).parts.flatMap(({ halves, ...lesson }) =>
  halves.map((segs, h): Session => ({
    id: `${lesson.id}-${h + 1}`,
    lesson,
    half: h === 0 ? 1 : 2,
    segments: segs.map((s, i) => {
      const clip = clipName(lesson.id, s.lines.map((l) => `${l.who}: ${l.text}`).join('\n'));
      const t = TIMES[clip] ?? { starts: [], length: 0 };
      return { ...s, id: `${lesson.id}|${h * halves[0]!.length + i}`, lesson, url: `/sounds/listening/${clip}.mp3`, ...t };
    }),
  })),
);
export const LESSONS: Lesson[] = [...new Map(SESSIONS.map((s) => [s.lesson.id, s.lesson])).values()];
export const sessionById = (id: string | undefined) => SESSIONS.find((s) => s.id === id);
const SEGMENTS = new Map(SESSIONS.flatMap((s) => s.segments).map((s) => [s.id, s]));
export const segmentsOf = (ids: string[]) => ids.flatMap((id) => SEGMENTS.get(id) ?? []);

export const PART_NAME: Record<Lesson['part'], string> = { 1: 'Hội thoại đời thường', 2: 'Một người giới thiệu', 3: 'Thảo luận học tập', 4: 'Bài giảng' };

export const answerText = (q: Question) => (q.kind === 'gap' ? q.accept[0]! : q.options[q.right]!);
const plain = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|an?) /, '');
export const isRight = (q: Question, given: string) => (q.kind === 'gap' ? q.accept.some((a) => plain(a) === plain(given)) : given === q.options[q.right]);

/** The line being spoken at `time`. */
export function lineAt(s: Pick<Segment, 'starts'>, time: number): number {
  let n = -1;
  while (n + 1 < s.starts.length && s.starts[n + 1]! <= time + 0.05) n++;
  return n;
}

/* ---------- what was answered ---------- */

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
function write(s: Store) {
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
    .filter(([id, t]) => !t.right && SEGMENTS.has(id))
    .sort(([, a], [, b]) => a.at.localeCompare(b.at))
    .map(([id]) => id);

const AGAIN = 2;
const AGAIN_WEEKEND = 5;
const isWeekend = (date: string) => [0, 6].includes(toDate(date).getDay());

/** Up to two parts still wrong, then the next half lesson; when all were heard, the one heard longest ago. The weekend only repeats. */
export function choose(s: Store, date: string): string[] {
  const wrong = wrongIds(s);
  if (isWeekend(date)) return wrong.slice(0, AGAIN_WEEKEND);
  const again = wrong.slice(0, AGAIN);
  const fresh = SESSIONS.find((x) => x.segments.some((g) => !s.tries[g.id]));
  if (fresh) return [...again, ...fresh.segments.filter((g) => !s.tries[g.id]).map((g) => g.id)];
  const last = (x: Session) => x.segments.map((g) => s.tries[g.id]!.at).sort().at(-1)!;
  const oldest = [...SESSIONS].sort((a, b) => last(a).localeCompare(last(b)))[0]!;
  return [...new Set([...again, ...oldest.segments.map((g) => g.id)])];
}

/** The parts of a day; chosen once, when the day is opened. */
export function openDay(date: string): string[] {
  const s = readStore();
  const have = s.days[date];
  if (have) return have.items;
  const items = choose(s, date);
  if (items.length) write({ ...s, days: { ...s.days, [date]: { items, at: new Date().toISOString() } } });
  return items;
}
export const isAnswered = (s: Store, id: string, date: string) => (s.tries[id]?.on ?? '') >= date;
export function listeningDone(date: string, today: string): boolean {
  if (date > today) return false;
  const s = readStore();
  const day = s.days[date];
  if (!day) return isWeekend(date) && wrongIds(s).length === 0;
  return day.items.every((id) => isAnswered(s, id, date));
}

/** How a half lesson stands: parts heard, and right the last time. */
export function sessionState(s: Store, x: Session) {
  const tries = x.segments.flatMap((g) => s.tries[g.id] ?? []);
  return { heard: tries.length, right: tries.filter((t) => t.right).length, total: x.segments.length };
}
