import { TOPICS, type QuizItem } from '@/lib/grammar/drills';
import { GRAMMAR_TOPICS, type Mcq } from '@/lib/practice-daily';
import { GRAMMAR_SEQUENCE, LIGHT_FROM, NEW_WORDS, TARGET, addDays, daysBetween, type PlanWord } from '@/lib/roadmap/plan';

/**
 * The path to the target band as two chains of chapters, grammar and vocabulary, redesigned on 12/12/2026.
 * A chapter is left only by passing its test (≥ 50 % of the answers, first attempt of each question); the next one
 * opens at once, whatever the date. Everybody starts again at 0 %. The dates are only a guide: by when each
 * chapter should be passed to leave the last five weeks before the exam free for practice tests.
 */
export const PATH_START = '2026-12-12';
export const MOCK_START = '2027-03-08';
export const WORDS_PER_CHAPTER = 150;
export const TEST_PASS = 0.5;

export type TrackId = 'grammar' | 'vocab';

export interface PathChapter {
  id: string;
  track: TrackId;
  n: number;
  title: string;
  /** pass it by this day to stay on schedule */
  due: string;
  /** grammar topic of the lesson */
  topic?: string;
  words?: PlanWord[];
}

/** Evenly spread: chapter n of `total` is due n/total of the way from the start to `end`. */
const dueDate = (n: number, total: number, end: string, from = PATH_START) => addDays(from, Math.round((daysBetween(from, end) * n) / total));

/** New words run out in early February at 15 a day. */
const VOCAB_END = '2027-02-05';
const GRAMMAR_END = addDays(MOCK_START, -1);

export const GRAMMAR_CHAPTERS: PathChapter[] = GRAMMAR_SEQUENCE.map((topic, i) => ({
  id: `g:${topic}`,
  track: 'grammar',
  n: i + 1,
  title: TOPICS.find((t) => t.id === topic)?.title_vi ?? topic,
  // no chapter was passed before the lighter plan, so the dates count from there
  due: dueDate(i + 1, GRAMMAR_SEQUENCE.length, GRAMMAR_END, LIGHT_FROM),
  topic,
}));

const vocabCount = Math.ceil(NEW_WORDS.length / WORDS_PER_CHAPTER);
export const VOCAB_CHAPTERS: PathChapter[] = Array.from({ length: vocabCount }, (_, i) => {
  const words = NEW_WORDS.slice(i * WORDS_PER_CHAPTER, (i + 1) * WORDS_PER_CHAPTER);
  const topics = [...new Set(words.map((w) => w.topic))];
  return {
    id: `v:${i + 1}`,
    track: 'vocab',
    n: i + 1,
    title: topics.length > 2 ? `${topics[0]} → ${topics.at(-1)}` : topics.join(' · '),
    due: dueDate(i + 1, vocabCount, VOCAB_END),
    words,
  };
});

export const CHAPTERS = [...GRAMMAR_CHAPTERS, ...VOCAB_CHAPTERS];
export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);

/* ---------- progress (this browser) ---------- */

export const PATH_KEY = 'path:v1';
export interface TestResult {
  score: number;
  total: number;
  at: string;
}
export type PathStore = Record<string, TestResult>;

export function readPath(): PathStore {
  try {
    return JSON.parse(localStorage.getItem(PATH_KEY) ?? '{}') as PathStore;
  } catch {
    return {};
  }
}

/** Keeps only passes: a failed attempt changes nothing, a passed chapter stays passed. */
export function saveTest(chapter: string, score: number, total: number): boolean {
  const ok = total > 0 && score / total >= TEST_PASS;
  if (!ok) return false;
  const all = readPath();
  if (!all[chapter] || score / total > all[chapter]!.score / all[chapter]!.total) all[chapter] = { score, total, at: new Date().toISOString() };
  try {
    localStorage.setItem(PATH_KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
  return true;
}

export type ChapterState = 'done' | 'current' | 'locked';

export function trackState(chapters: PathChapter[], store: PathStore = readPath()) {
  const current = chapters.find((c) => !store[c.id]);
  const list = chapters.map((c) => ({ ...c, state: (store[c.id] ? 'done' : c === current ? 'current' : 'locked') as ChapterState }));
  const done = list.filter((c) => c.state === 'done').length;
  return { chapters: list, current: list.find((c) => c.state === 'current'), done, total: list.length, pct: list.length ? Math.floor((done / list.length) * 100) : 0 };
}

/** Days past the current chapter's date (0 = on schedule). */
export const daysBehind = (c: PathChapter | undefined, today: string) => (c && today > c.due ? daysBetween(c.due, today) : 0);

export const daysToExam = (today: string) => Math.max(0, daysBetween(today, TARGET));

/* ---------- chapter tests ---------- */

/** Which multiple-choice banks ask about each grammar chapter. */
export const MCQ_OF: Record<string, string[]> = {
  'nouns-articles': ['nouns-count', 'articles'],
  agreement: ['agreement'],
  'present-simple': ['present-simple'],
  'past-simple': ['past-simple'],
  'present-perfect': ['present-perfect'],
  future: ['future'],
  passive: ['passive'],
  'verb-patterns': ['gerund-infinitive'],
  'word-order': ['sentence-patterns'],
  comparison: ['comparison'],
  'contrast-cause': ['linking'],
  linking: ['linking'],
  relative: ['relative'],
  conditionals: ['conditionals'],
  'conditionals-3': ['conditionals-3'],
  modals: ['modals'],
};

function pick<T>(list: T[], n: number, random: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a.slice(0, n);
}

/** A new draw on every attempt: grammar 12 questions from the chapter's banks, vocabulary 20 words of the chapter. */
export function testItems(c: PathChapter, random: () => number = Math.random): Mcq[] {
  if (c.track === 'grammar') {
    const quiz: QuizItem[] = TOPICS.find((t) => t.id === c.topic)?.quiz ?? [];
    const own = quiz.map((q, i) => ({ id: `pt:${c.topic}:${i}`, q: q.q, o: q.options, a: q.answer, w: q.why_vi, label: c.title }));
    const bank = GRAMMAR_TOPICS.filter((t) => MCQ_OF[c.topic!]?.includes(t.id)).flatMap((t) => t.items.map((x, i) => ({ id: `g:${t.id}:${i}`, q: x.q, o: x.o, a: x.a, w: x.w, label: c.title })));
    return pick([...pick(own, 4, random), ...pick(bank, 12 - Math.min(4, own.length), random)], 12, random);
  }
  const words = c.words ?? [];
  return pick(words, 20, random).map((w) => {
    const others = pick([...new Set(words.filter((x) => x.m !== w.m).map((x) => x.m))], 3, random);
    const options = pick([w.m, ...others], 4, random);
    return { id: `pv:${w.t}`, q: w.t, o: options, a: options.indexOf(w.m), w: w.ex ?? `${w.t}: ${w.m}`, label: c.title };
  });
}
