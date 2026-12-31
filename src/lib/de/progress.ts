import { localDay, type HskCard } from '@/lib/hsk/plan';
import { COURSE, lessonByN, PARTS, wordById, type DePart } from './course';
import { SOUND_LESSONS } from './sounds';

/** What the learner did on the German site; kept in the browser under DE_KEY and copied to the account (lib/sync/merge.ts). */
export const DE_KEY = 'de:v1';
export interface PartResult {
  score: number;
  total: number;
  at: string;
}
export interface DeProgress {
  /** spaced review of words, by word id; `at` lets two devices agree on the later one */
  cards: Record<string, HskCard & { at: string }>;
  /** finished parts: "12:words", and "s1" for a sound lesson */
  parts: Record<string, PartResult>;
  /** grammar questions answered wrong: open until answered right at the first try in a review */
  fixes: Record<string, { open: boolean; at: string }>;
}
export const EMPTY: DeProgress = { cards: {}, parts: {}, fixes: {} };

export function parseProgress(raw: string | null): DeProgress {
  try {
    const p = raw ? (JSON.parse(raw) as Partial<DeProgress>) : null;
    return p && typeof p === 'object' ? { cards: p.cards ?? {}, parts: p.parts ?? {}, fixes: p.fixes ?? {} } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export const partKey = (n: number, part: DePart) => `${n}:${part}`;
export const partsDone = (p: DeProgress, n: number) => PARTS.filter((x) => p.parts[partKey(n, x.id)]).length;
export const lessonDone = (p: DeProgress, n: number) => partsDone(p, n) === PARTS.length;
/** A lesson opens when the one before it is finished. */
export const lessonOpen = (p: DeProgress, n: number) => n === 1 || lessonDone(p, n - 1);
export const nextLesson = (p: DeProgress) => COURSE.find((l) => !lessonDone(p, l.n));
export const nextPart = (p: DeProgress, n: number) => PARTS.find((x) => !p.parts[partKey(n, x.id)]);
export const nextSound = (p: DeProgress) => SOUND_LESSONS.find((l) => !p.parts[`s${l.n}`]);

export const learntCards = (p: DeProgress) => Object.values(p.cards).filter((c) => wordById(c.word_id));
export const dueCards = (p: DeProgress, now = Date.now()) => learntCards(p).filter((c) => Date.parse(c.due_at) <= now).sort((a, b) => a.due_at.localeCompare(b.due_at));
/** grammar questions to ask again: missed on an earlier day, oldest first */
export const openFixes = (p: DeProgress, day: string) =>
  Object.entries(p.fixes)
    .filter(([k, f]) => f.open && localDay(new Date(f.at)) < day && lessonByN(Number(k.split(':')[0])))
    .sort((a, b) => a[1].at.localeCompare(b[1].at))
    .map(([k]) => k);

export function withCards(p: DeProgress, cards: HskCard[], at: string): DeProgress {
  return { ...p, cards: { ...p.cards, ...Object.fromEntries(cards.map((c) => [c.word_id, { ...c, at }])) } };
}
/** A finished part keeps its best score. */
export function withPart(p: DeProgress, key: string, r: PartResult): DeProgress {
  const old = p.parts[key];
  return { ...p, parts: { ...p.parts, [key]: old && old.score / old.total > r.score / r.total ? { ...old, at: r.at } : r } };
}
/** Grammar questions asked in a lesson or a review: a miss opens the question, a first-try answer closes it. */
export function withFixes(p: DeProgress, asked: string[], misses: Record<string, number>, at: string): DeProgress {
  const fixes = { ...p.fixes };
  for (const k of asked) if (misses[k]) fixes[k] = { open: true, at };
  else if (fixes[k]?.open) fixes[k] = { open: false, at };
  return { ...p, fixes };
}
