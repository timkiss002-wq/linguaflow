import courseJson from '../../../content/de/a1.json';
import { shuffle } from '@/lib/hsk/session';
import { SOUND_LESSONS, type SoundLesson } from './sounds';

/**
 * The German site: four sound lessons, then 30 lessons of about 15 minutes for the basics of A1. A lesson has three parts of
 * five minutes: words (10, nouns with their article), one grammar point, and a conversation the learner takes part in.
 * Content: content/de/a1-*.txt, built and checked by scripts/build-de-a1.ts.
 */
export type Article = 'der' | 'die' | 'das';
export interface DeWord {
  id: string;
  /** with the article for a noun: "die Tasche" */
  de: string;
  art?: Article;
  plural?: string;
  vi: string;
  /** an emoji */
  pic: string;
  ex: string;
  exVi: string;
}
export type DePlace = 'cafe' | 'supermarket' | 'park' | 'home' | 'class' | 'clinic' | 'friends' | 'shop';
export interface TalkLine {
  /** 'Du' is the learner */
  who: string;
  de: string;
  vi: string;
  /** replies that do not fit, for a line of the learner */
  wrong?: string[];
}
export interface DeLesson {
  n: number;
  title: string;
  vi: string;
  emoji: string;
  place: DePlace;
  words: DeWord[];
  small: { de: string; vi: string }[];
  pattern: string;
  explain: string;
  examples: { de: string; vi: string }[];
  /** the first option is the right one */
  quiz: { q: string; options: string[]; vi: string; why: string }[];
  mistakes: { before: string; wrong: string; right: string; after: string; vi: string; why: string }[];
  talk: TalkLine[];
  /** about the conversation; the first option is the right one */
  check: { q: string; options: string[] };
}

export const COURSE = (courseJson as unknown as { lessons: DeLesson[] }).lessons;
export const WORDS: DeWord[] = COURSE.flatMap((l) => l.words);
export const lessonByN = (n: number) => COURSE.find((l) => l.n === n);
const byId = new Map(WORDS.map((w) => [w.id, w]));
export const wordById = (id: string) => byId.get(id);
export const lessonOfWord = (id: string) => Number(id.slice(3, 5));

export type DePart = 'words' | 'grammar' | 'talk';
export const PARTS: { id: DePart; name: string; help: string }[] = [
  { id: 'words', name: 'Từ vựng', help: 'Xem 10 từ mới, rồi chọn nghĩa, chọn der / die / das và gõ lại. Từ học xong tự vào lịch ôn.' },
  { id: 'grammar', name: 'Ngữ pháp', help: 'Một điểm ngữ pháp: đọc ngắn, chọn dạng đúng, tìm lỗi sai, ghép câu.' },
  { id: 'talk', name: 'Hội thoại', help: 'Nghe và chọn câu trả lời hợp lý như đang nói chuyện thật, rồi đọc to theo.' },
];
export const PART_MINUTES = 5;
/** how many words one review takes */
export const REVIEW_MAX = 20;

/* ---------- questions ---------- */

export type Question =
  | { kind: 'choice'; key: string; task: string; prompt?: string; promptLang?: 'de' | 'vi'; note?: string; say?: string; pic?: string; options: string[]; optionsLang: 'de' | 'vi'; answer: number; reveal?: string; why?: string }
  | { kind: 'type'; key: string; prompt: string; pic?: string; hint?: string; say: string; answer: string; reveal: string }
  | { kind: 'mistake'; key: string; pieces: string[]; answer: number; vi: string; right: string; say: string; why: string }
  | { kind: 'tiles'; key: string; prompt: string; say: string; tiles: string[]; answer: string[] };

function choice(right: string, pool: string[], seed: number, n = 4) {
  const wrong = shuffle([...new Set(pool)].filter((x) => x !== right), seed).slice(0, n - 1);
  const options = shuffle([right, ...wrong], seed + 7);
  return { options, answer: options.indexOf(right) };
}

/** The word without its article. */
export const bare = (w: DeWord) => (w.art ? w.de.slice(4) : w.de);
const ARTICLES: Article[] = ['der', 'die', 'das'];
/** a noun that only exists in the plural (die Eltern, die Leute): its article teaches nothing */
const pluralOnly = (w: DeWord) => w.de === 'die Eltern' || w.de === 'die Leute';

/** Three rounds: the word → its meaning; der/die/das (or, for other words, hear → choose the word); the meaning → type the word. */
export function wordQuestions(words: DeWord[], seed: number, pool: DeWord[] = WORDS): Question[] {
  const near = (w: DeWord) => {
    const same = words.filter((x) => x.id !== w.id && x.vi !== w.vi);
    return same.length >= 6 ? same : [...same, ...pool.filter((x) => x.id !== w.id && x.vi !== w.vi)];
  };
  const r1 = shuffle(words, seed).map((w, i): Question => ({
    kind: 'choice', key: w.id, task: 'Từ này nghĩa là gì?', prompt: w.de, promptLang: 'de', say: w.de,
    ...choice(w.vi, near(w).map((x) => x.vi), seed + i), optionsLang: 'vi', reveal: `${w.de} = ${w.vi}`,
  }));
  const r2 = shuffle(words, seed + 1).map((w, i): Question =>
    w.art && !pluralOnly(w)
      ? { kind: 'choice', key: w.id, task: 'der, die hay das?', prompt: `___ ${bare(w)}`, promptLang: 'de', pic: w.pic, note: w.vi, options: ARTICLES, optionsLang: 'de', answer: ARTICLES.indexOf(w.art), reveal: w.plural ? `${w.de} · số nhiều: die ${w.plural}` : w.de, why: undefined }
      : { kind: 'choice', key: w.id, task: 'Nghe rồi chọn từ', say: w.de, ...choice(w.de, near(w).map((x) => x.de), seed + 100 + i), optionsLang: 'de', reveal: `${w.de} = ${w.vi}` });
  const r3 = shuffle(words, seed + 2).map((w): Question => ({ kind: 'type', key: w.id, prompt: w.vi, pic: w.pic, hint: w.art ? 'Gõ cả mạo từ nếu nhớ' : undefined, say: w.de, answer: w.de, reveal: w.de }));
  return [...r1, ...r2, ...r3];
}

/** Word tiles: split at spaces; punctuation stays on its word. */
export const tilesOf = (de: string) => de.split(/\s+/).filter(Boolean);
function tiles(key: string, s: { de: string; vi: string }, seed: number): Question {
  const answer = tilesOf(s.de);
  let t = shuffle(answer, seed);
  if (t.join(' ') === answer.join(' ')) t = [...t.slice(1), t[0]!];
  return { kind: 'tiles', key, prompt: s.vi, say: s.de, tiles: t, answer };
}

/** The questions of a grammar point have fixed keys ("12:q3"), so a missed one can come back in a later review. */
export function grammarQuestions(l: DeLesson, seed: number): Question[] {
  const quiz = l.quiz.map((q, i): Question => {
    const options = shuffle(q.options, seed + i);
    return { kind: 'choice', key: `${l.n}:q${i}`, task: 'Chọn từ đúng', prompt: q.q, promptLang: 'de', note: q.vi, options, optionsLang: 'de', answer: options.indexOf(q.options[0]!), reveal: q.q.replace('___', q.options[0]!), why: q.why };
  });
  const mistakes = l.mistakes.map((m, i): Question => {
    const head = m.before.trim().split(/\s+/).filter(Boolean);
    return { kind: 'mistake', key: `${l.n}:f${i}`, pieces: [...head, m.wrong, ...m.after.trim().split(/\s+/).filter(Boolean)], answer: head.length, vi: m.vi, right: m.right, say: `${m.before}${m.right}${m.after}`, why: m.why };
  });
  const build = l.examples.filter((e) => !e.de.includes('–') && tilesOf(e.de).length > 2 && tilesOf(e.de).length <= 9).map((e, i) => tiles(`${l.n}:t${i}`, e, seed + 50 + i));
  return [...shuffle(quiz, seed + 3), ...mistakes, ...build];
}
/** A grammar question by its key, to ask it again. */
export function grammarByKey(key: string, seed: number): Question | undefined {
  const l = lessonByN(Number(key.split(':')[0]));
  return l && grammarQuestions(l, seed).find((q) => q.key === key);
}

/** After the conversation: hear a line → its meaning, build the learner's own lines, and one question about the whole. */
export function talkQuestions(l: DeLesson, seed: number): Question[] {
  const them = l.talk.filter((t) => t.who !== 'Du' && tilesOf(t.de).length > 1);
  const mine = l.talk.filter((t) => t.who === 'Du' && tilesOf(t.de).length > 2 && tilesOf(t.de).length <= 10);
  const all = l.talk.map((t) => t.vi);
  const c = { options: shuffle(l.check.options, seed + 9) };
  return [
    { kind: 'choice', key: 'check', task: 'Nhớ lại hội thoại', prompt: l.check.q, promptLang: 'vi', ...c, optionsLang: 'vi', answer: c.options.indexOf(l.check.options[0]!) },
    ...shuffle(them, seed).slice(0, 3).map((t, i): Question => ({ kind: 'choice', key: `m${i}`, task: 'Nghe câu rồi chọn nghĩa', say: t.de, ...choice(t.vi, all, seed + 20 + i), optionsLang: 'vi', reveal: `${t.de} = ${t.vi}` })),
    ...shuffle(mine, seed + 1).slice(0, 3).map((t, i) => tiles(`b${i}`, t, seed + 40 + i)),
  ];
}

/** Sounds: read the letters → how they sound, then hear a word → choose it among words of the lesson. */
export function soundQuestions(l: SoundLesson, seed: number): Question[] {
  const words = l.items.flatMap((i) => i.words);
  return [
    ...shuffle(l.items, seed).map((it, i): Question => ({ kind: 'choice', key: it.id, task: 'Đọc thế nào?', prompt: it.text, promptLang: 'de', ...choice(it.how, l.items.map((x) => x.how), seed + i), optionsLang: 'vi', reveal: `${it.text}: ${it.how} · ${it.words.map((w) => w.de).join(', ')}`, why: undefined })),
    ...shuffle(words, seed + 1).slice(0, 10).map((w, i): Question => ({ kind: 'choice', key: `w-${w.de}`, task: 'Nghe rồi chọn từ', say: w.de, ...choice(w.de, words.map((x) => x.de), seed + 30 + i), optionsLang: 'de', reveal: `${w.de} = ${w.vi}` })),
  ];
}
export const soundLesson = (n: number) => SOUND_LESSONS.find((l) => l.n === n);

/* ---------- marking a typed word ---------- */

const fold = (s: string) => s.normalize('NFC').toLocaleLowerCase('de').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]/g, '');
const plain = (s: string) => s.normalize('NFC').toLocaleLowerCase('de').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z]/g, '');

/**
 * ä ö ü ß may be typed ae oe ue ss; capitals do not matter. A noun may leave its article out, but a wrong article is wrong.
 * `note` says what is worth a second look in an answer that counts.
 */
export function markTyped(answer: string, typed: string): { ok: boolean; note?: string } {
  const art = /^(der|die|das) (.+)$/.exec(answer);
  const given = typed.trim().replace(/\s+/g, ' ');
  if (fold(given) === fold(answer)) return { ok: true };
  if (!art) return plain(given) === plain(answer) ? { ok: false, note: 'Thiếu dấu hai chấm: ä ö ü' } : { ok: false };
  const g = /^(der|die|das) (.+)$/i.exec(given);
  if (g && fold(g[2]!) === fold(art[2]!)) return { ok: false, note: `Đúng từ nhưng sai mạo từ: ${answer}` };
  if (fold(given) === fold(art[2]!)) return { ok: true, note: `Nhớ kèm mạo từ: ${answer}` };
  return plain(given) === plain(art[2]!) || plain(given) === plain(answer) ? { ok: false, note: 'Thiếu dấu hai chấm: ä ö ü' } : { ok: false };
}
