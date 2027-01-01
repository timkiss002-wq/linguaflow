import courseJson from '../../../content/ko/topik1.json';
import { shuffle } from '@/lib/hsk/session';

/**
 * Korean course for TOPIK I: 60 sessions of one hour (Tuesday and Saturday), each in four parts of 15 minutes —
 * words (listen and choose, short words typed), grammar (explanation, then choose the right form), talk
 * (a short dialogue, then listen → meaning and build the sentence from word tiles) and review
 * (mixed questions from the sessions before it).
 */
export interface KoWord {
  id: string;
  ko: string;
  vi: string;
  /** an example sentence made of words taught up to this session */
  ex: string;
  exVi: string;
}
export interface KoGrammar {
  pattern: string;
  explain: string;
  examples: { ko: string; vi: string }[];
  quiz: { q: string; options: string[]; answer: number; vi: string }[];
}
export interface KoLesson {
  n: number;
  title: string;
  vi: string;
  words: KoWord[];
  grammar: KoGrammar[];
  /** the learner speaks second; their lines carry two replies that do not fit */
  dialogue: { who: string; ko: string; vi: string; wrong?: string[] }[];
}
export const COURSE: KoLesson[] = (courseJson as { lessons: KoLesson[] }).lessons;
export const COURSE_WORDS: KoWord[] = COURSE.flatMap((l) => l.words);
export const lessonByN = (n: number) => COURSE.find((l) => l.n === n);
export const wordById = (id: string) => COURSE_WORDS.find((w) => w.id === id);
/** ids of course words, including those of the earlier 30-lesson course (`ko-l…`), which are kept in the database */
export const isCourseId = (id: string) => /^ko-[lt]\d/.test(id);

/** Tuesday and Saturday, starting Tuesday 22 Dec 2026: session 1 is a Tuesday, session 2 the Saturday after. */
const FIRST_SESSION = Date.UTC(2026, 11, 22);
export function sessionDate(n: number): Date {
  const week = Math.floor((n - 1) / 2);
  const dayOffset = (n - 1) % 2 === 0 ? 0 : 4;
  return new Date(FIRST_SESSION + (week * 7 + dayOffset) * 86_400_000);
}

export type KoPart = 'words' | 'grammar' | 'talk' | 'review';
export const PARTS: { id: KoPart; name: string; help: string }[] = [
  { id: 'words', name: 'Từ vựng', help: 'Nghe và chọn nghĩa, nghe và chọn chữ, gõ từ ngắn. Từ học xong được đưa vào ôn tập.' },
  { id: 'grammar', name: 'Ngữ pháp', help: 'Đọc giải thích và ví dụ, rồi chọn dạng đúng.' },
  { id: 'talk', name: 'Hội thoại & câu', help: 'Nghe và chọn câu trả lời như đang nói chuyện thật, rồi nghe câu → chọn nghĩa và ghép câu.' },
  { id: 'review', name: 'Ôn & luyện', help: 'Trộn từ vựng, ngữ pháp và câu của các buổi trước để nhớ lâu hơn.' },
];
/** each part is meant to take about this long */
export const PART_MINUTES = 15;

/* ---------- questions ---------- */

/** a sentence shown with the answer */
export interface Example {
  ko: string;
  vi: string;
}

export type Question =
  | { kind: 'choice'; key: string; prompt: string; promptLang: 'ko' | 'vi'; say?: string; hideText?: boolean; note?: string; options: string[]; optionsLang: 'ko' | 'vi'; answer: number; reveal?: string; example?: Example }
  /** quiet: recall from the meaning, the word is only heard after answering */
  | { kind: 'type'; key: string; prompt: string; say: string; quiet?: boolean; answer: string; reveal: string; example?: Example }
  | { kind: 'tiles'; key: string; prompt: string; say: string; tiles: string[]; answer: string[] };

/** a word short enough to type: one block of Hangul, at most 3 syllables */
export const typeable = (ko: string) => /^[가-힣]{1,3}$/.test(ko);

function pick<T>(pool: T[], not: (x: T) => boolean, n: number, seed: number): T[] {
  return shuffle(
    pool.filter((x) => !not(x)),
    seed,
  ).slice(0, n);
}

function choice4(right: string, pool: string[], seed: number) {
  const wrong = pick([...new Set(pool)], (x) => x === right, 3, seed);
  const options = shuffle([right, ...wrong], seed + 7);
  return { options, answer: options.indexOf(right) };
}

/**
 * Words: three rounds over the lesson words — hear and see → choose the meaning; hear only → choose the word;
 * read the meaning → type the word (short words) or choose it. Distractors come from the same lesson first.
 */
export function wordQuestions(words: KoWord[], seed: number, pool: KoWord[] = COURSE_WORDS): Question[] {
  const near = (w: KoWord) => {
    const same = words.filter((x) => x.id !== w.id);
    return same.length >= 6 ? same : [...same, ...pool.filter((x) => x.id !== w.id)];
  };
  const r1 = words.map((w, i): Question => {
    const c = choice4(w.vi, near(w).filter((x) => x.ko !== w.ko).map((x) => x.vi), seed + i);
    return { kind: 'choice', key: w.id, prompt: w.ko, promptLang: 'ko', say: w.ko, options: c.options, optionsLang: 'vi', answer: c.answer, example: exampleOf(w) };
  });
  const r2 = shuffle(words, seed + 1).map((w, i): Question => {
    const c = choice4(w.ko, near(w).filter((x) => x.vi !== w.vi).map((x) => x.ko), seed + 100 + i);
    return { kind: 'choice', key: w.id, prompt: 'Nghe rồi chọn từ', promptLang: 'vi', say: w.ko, hideText: true, options: c.options, optionsLang: 'ko', answer: c.answer, reveal: `${w.ko} — ${w.vi}` };
  });
  const r3 = shuffle(words, seed + 2).map((w, i): Question => {
    if (typeable(w.ko)) return { kind: 'type', key: w.id, prompt: w.vi, say: w.ko, answer: w.ko, reveal: w.ko, example: exampleOf(w) };
    const c = choice4(w.ko, near(w).filter((x) => x.vi !== w.vi).map((x) => x.ko), seed + 200 + i);
    return { kind: 'choice', key: w.id, prompt: w.vi, promptLang: 'vi', options: c.options, optionsLang: 'ko', answer: c.answer, reveal: w.ko, example: exampleOf(w) };
  });
  return [...r1, ...r2, ...r3];
}

const exampleOf = (w: KoWord): Example => ({ ko: w.ex, vi: w.exVi });
/** The example with the word left out, when the sentence has the word as it is in the dictionary (verbs change their ending). */
export function gapOf(w: KoWord): string | null {
  const at = w.ex.indexOf(w.ko);
  return w.ko.length > 1 && !w.ko.endsWith('다') && at >= 0 && w.ex.indexOf(w.ko, at + 1) < 0 && (at === 0 || w.ex[at - 1] === ' ') ? `${w.ex.slice(0, at)}( )${w.ex.slice(at + w.ko.length)}` : null;
}

/** Review in three steps: the word → its meaning; the word in its sentence (or, for verbs, hear → choose); the meaning → the word. */
export function reviewWordQuestions(words: KoWord[], seed: number): Question[] {
  const [n, all] = [words.length, wordQuestions(words, seed)];
  const byId = new Map(words.map((w) => [w.id, w]));
  const middle = all.slice(n, 2 * n).map((q, i): Question => {
    const w = byId.get(q.key)!;
    const gap = gapOf(w);
    if (!gap) return q.kind === 'choice' ? { ...q, example: exampleOf(w) } : q;
    const c = choice4(w.ko, COURSE_WORDS.filter((x) => x.vi !== w.vi && gapOf(x) && !w.ex.includes(x.ko)).map((x) => x.ko), seed + 300 + i);
    return { kind: 'choice', key: w.id, prompt: gap, promptLang: 'ko', note: w.exVi, options: c.options, optionsLang: 'ko', answer: c.answer, reveal: `${w.ko} — ${w.vi}`, example: exampleOf(w) };
  });
  const recall = all.slice(2 * n).map((q): Question => (q.kind === 'type' ? { ...q, quiet: true } : q));
  return [...all.slice(0, n), ...middle, ...recall];
}

export function grammarQuestions(lesson: KoLesson, seed: number): Question[] {
  const qs = lesson.grammar.flatMap((g, gi) =>
    g.quiz.map(
      (q, qi): Question => ({
        kind: 'choice',
        key: `g${gi}-${qi}`,
        prompt: q.q,
        promptLang: 'ko',
        note: q.vi,
        options: q.options,
        optionsLang: 'ko',
        answer: q.answer,
        reveal: q.q.replace('___', q.options[q.answer]!),
      }),
    ),
  );
  return shuffle(qs, seed);
}

/** A grammar question of any session by the key it is remembered under ("12:g0-3"). */
export function grammarByKey(key: string, seed: number): Question | undefined {
  const [n, k] = key.split(':');
  const l = lessonByN(Number(n));
  const q = l && grammarQuestions(l, seed).find((x) => x.key === k);
  return q && { ...q, key };
}

/** The sentences practised in "talk": the grammar examples and the shorter dialogue lines. */
export function talkSentences(lesson: KoLesson): { ko: string; vi: string }[] {
  const all = [...lesson.grammar.flatMap((g) => g.examples), ...lesson.dialogue.map((d) => ({ ko: d.ko, vi: d.vi }))];
  const seen = new Set<string>();
  return all.filter((s) => {
    const n = tilesOf(s.ko).length;
    if (n < 2 || n > 8 || seen.has(s.ko)) return false;
    seen.add(s.ko);
    return true;
  });
}

/** Word tiles: split at spaces, punctuation stays on its word. */
export const tilesOf = (ko: string) => ko.split(/\s+/).filter(Boolean);

export function talkQuestions(lesson: KoLesson, seed: number): Question[] {
  const ss = talkSentences(lesson);
  const meaning = ss.map((s, i): Question => {
    const c = choice4(s.vi, ss.filter((x) => x.ko !== s.ko).map((x) => x.vi), seed + i);
    return { kind: 'choice', key: `m${i}`, prompt: 'Nghe câu rồi chọn nghĩa', promptLang: 'vi', say: s.ko, hideText: true, options: c.options, optionsLang: 'vi', answer: c.answer, reveal: `${s.ko} — ${s.vi}` };
  });
  const build = ss.map((s, i): Question => {
    const answer = tilesOf(s.ko);
    let tiles = shuffle(answer, seed + 50 + i);
    if (answer.length > 1 && tiles.join(' ') === answer.join(' ')) tiles = [...tiles.slice(1), tiles[0]!];
    return { kind: 'tiles', key: `t${i}`, prompt: s.vi, say: s.ko, tiles, answer };
  });
  return [...shuffle(meaning, seed + 3), ...shuffle(build, seed + 4)];
}

/** Review: words of the three sessions before, then grammar and sentences of the previous one (the first session reviews itself). */
export function reviewQuestions(lesson: KoLesson, seed: number): Question[] {
  const earlier = COURSE.filter((l) => l.n < lesson.n && l.n >= lesson.n - 3);
  const source = earlier.length ? earlier : [lesson];
  const prev = source[source.length - 1]!;
  const words = shuffle(source.flatMap((l) => l.words), seed).slice(0, 10);
  const wordQs = wordQuestions(words, seed + 1, COURSE_WORDS).slice(0, words.length);
  const grammarQs = grammarQuestions(prev, seed + 2).slice(0, 5);
  const talkQs = talkQuestions(prev, seed + 3).slice(0, 5);
  return [...wordQs, ...grammarQs, ...talkQs].map((q, i) => ({ ...q, key: `r${i}-${q.key}` }));
}

/** Hangul only: spaces and punctuation do not count. */
export const sameKo = (a: string, b: string) => {
  const n = (s: string) => s.normalize('NFC').replace(/[\s\p{P}\p{S}]/gu, '');
  return n(a) === n(b);
};
