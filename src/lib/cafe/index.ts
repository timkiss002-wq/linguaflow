import cafeJson from '../../../content/daily/cafe.json';
import { STRUCTURES, structureById } from '@/lib/grammar/structures';
import { addDays, daysBetween, toDate } from '@/lib/roadmap/plan';
import type { Light, SpeakerId, Weather } from './types';

/**
 * The café of the home page (02/01/2027): every day somebody there says one sentence with a word missing — the grammar
 * question of the day. Another one only comes when the learner asks for it. Content: content/daily/cafe.txt.
 */
export const CAFE_KEY = 'cafe:v1';

export interface CafeQuestion {
  id: string;
  /** the structure it belongs to (lib/grammar/structures) */
  topic: string;
  who: SpeakerId;
  /** the sentence: {the missing words}, [what shows which answer is right] */
  s: string;
  vi?: string;
  /** what to remember, in one sentence */
  key?: string;
  why: string;
  o: string[];
  a: number;
  /** why each wrong option is wrong */
  no: Record<string, string>;
  forms: string[];
  more: [en: string, vi: string];
}

interface RawQuestion {
  id: string;
  topic: string;
  who: string;
  s: string;
  vi: string;
  key: string;
  why: string;
  form: string;
  more: string[];
  o: string[];
  a: number;
  no: Record<string, string>;
}
export const QUESTIONS: CafeQuestion[] = (cafeJson as unknown as { questions: RawQuestion[] }).questions.map(({ form, ...q }) => ({ ...q, who: q.who as SpeakerId, more: q.more as [string, string], forms: form.split(' · ') }));

/** When all of them have been asked: the questions of the structures, which Mrs Rose reads from the paper. */
export const PAPER: CafeQuestion[] = STRUCTURES.flatMap((st) =>
  st.quiz.flatMap((x, i): CafeQuestion[] => {
    // "Which sentence is correct?" has no gap to speak with
    if (!x.q.includes('___')) return [];
    const ex = st.examples[i % st.examples.length]!;
    return [{ id: `st:${st.id}:${i}`, topic: st.id, who: 'rose', s: x.q.replace('___', `{${x.o[x.a]}}`), why: x.w, o: x.o, a: x.a, no: {}, forms: st.formulas, more: [ex.en, ex.vi] }];
  }),
);
const ALL = [...QUESTIONS, ...PAPER];
const BY_ID = new Map(ALL.map((q) => [q.id, q]));
export const questionById = (id: string | undefined) => (id ? BY_ID.get(id) : undefined);
export const topicName = (id: string) => structureById(id)?.name ?? '';

/** The sentence cut into plain words, the gap and the parts that give the answer away. */
export interface Piece {
  t: 'text' | 'gap' | 'clue';
  v: string;
}
export const piecesOf = (s: string): Piece[] =>
  s
    .split(/(\{[^}]+\}|\[[^\]]+\])/)
    .filter(Boolean)
    .map((v) => (v.startsWith('{') ? { t: 'gap', v: v.slice(1, -1) } : v.startsWith('[') ? { t: 'clue', v: v.slice(1, -1) } : { t: 'text', v }));
/** "để trống", nothing goes into the gap: an option in Vietnamese, never the right one */
export const EMPTY = 'để trống';
/** The whole sentence, as it is read aloud; scripts/build-voices.py makes the same text for the recordings. */
export const said = (s: string) => s.replace(/[[\]{}]/g, '');

/* ---------- what is kept ---------- */

export interface CafeDay {
  q: string;
  /** right at the first try */
  ok: boolean;
  at: string;
}
export interface CafeStore {
  /** the question answered on each day; written with the answer, so a second device that only looked never wins over the one that answered */
  days: Record<string, CafeDay>;
  /** the last answer to every question met */
  seen: Record<string, { ok: boolean; at: string }>;
}
export function parseCafe(raw: string | null): CafeStore {
  try {
    const s = raw ? (JSON.parse(raw) as Partial<CafeStore>) : null;
    return { days: s?.days ?? {}, seen: s?.seen ?? {} };
  } catch {
    return { days: {}, seen: {} };
  }
}

const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA');
/** Counts up by one every day: the question, the cake and the flowers go with it. */
export const dayNumber = (date: string) => Math.max(0, daysBetween('2027-01-02', date));

/** The list read from one place on and round again. */
const from = (list: CafeQuestion[], start: number) => list.map((_, i) => list[(start + i) % list.length]!);
const oldest = (s: CafeStore, not?: string) => ALL.filter((q) => q.id !== not).sort((a, b) => (s.seen[a.id]?.at ?? '').localeCompare(s.seen[b.id]?.at ?? ''))[0]!;

/** The question of a day goes with the calendar, like the front page of a paper: the same one all day long, a new one the day after. */
export const questionOf = (s: CafeStore, date: string): CafeQuestion =>
  questionById(s.days[date]?.q) ?? from(QUESTIONS, dayNumber(date)).find((q) => !s.seen[q.id]) ?? PAPER.find((q) => !s.seen[q.id]) ?? oldest(s);

/** The first answer of the day is the one of the card; a wrong one stays wrong until the question is met again and answered right. */
export const withAnswer = (s: CafeStore, date: string, q: string, ok: boolean, at: string): CafeStore => ({
  days: s.days[date] ? s.days : { ...s.days, [date]: { q, ok, at } },
  seen: { ...s.seen, [q]: { ok, at } },
});

/** One more, when the learner asks: first what went wrong on an earlier day, then something new, from somebody else if possible. */
export function anotherQuestion(s: CafeStore, date: string, now: CafeQuestion): CafeQuestion {
  const again = Object.entries(s.seen)
    .filter(([id, x]) => !x.ok && id !== now.id && BY_ID.has(id) && dayOf(x.at) < date)
    .sort((a, b) => a[1].at.localeCompare(b[1].at))[0];
  if (again) return questionById(again[0])!;
  // from the far side of the list, so that the questions of the coming days are still new when their day comes
  const fresh = from(QUESTIONS, dayNumber(date) + QUESTIONS.length / 2).filter((q) => !s.seen[q.id] && q.id !== now.id);
  return fresh.find((q) => q.who !== now.who) ?? fresh[0] ?? PAPER.find((q) => !s.seen[q.id]) ?? oldest(s, now.id);
}

/** Monday to Sunday of the week of `date`, with who spoke on each day and how it went. */
export function weekOf(s: CafeStore, date: string) {
  const monday = addDays(date, -((toDate(date).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    const day = s.days[d];
    return { date: d, q: questionById(day?.q), ok: day?.ok, state: d === date ? ('today' as const) : d < date ? ('past' as const) : ('ahead' as const) };
  });
}

/* ---------- the café itself ---------- */

export const PEOPLE_OF: Record<SpeakerId, { name: string; about: string; right: string; wrong: string; voice: 'female' | 'male' }> = {
  mia: { name: 'Mia', about: 'pha chế', right: 'That’s it! Well done.', wrong: 'Oh, almost!', voice: 'female' },
  ben: { name: 'Ben', about: 'thợ bánh', right: 'Ha! Exactly right.', wrong: 'Hmm, not quite.', voice: 'male' },
  rose: { name: 'Mrs Rose', about: 'khách quen', right: 'Very good, dear.', wrong: 'Not this time, dear.', voice: 'female' },
  leo: { name: 'Leo', about: 'sinh viên', right: 'Yes! Nailed it.', wrong: 'I get that one wrong too.', voice: 'male' },
  anna: { name: 'Anna', about: 'khách quen', right: 'Perfect.', wrong: 'So close!', voice: 'female' },
  sam: { name: 'Sam', about: 'giao hàng', right: 'Right on time!', wrong: 'Wrong turn. Look again.', voice: 'male' },
};

export const lightAt = (hour: number): Light => (hour < 5 || hour >= 18 ? 'night' : hour < 10 ? 'morning' : hour < 16 ? 'day' : 'dusk');
/** The sky of a day, drawn by lot: mostly sun, sometimes clouds or rain. */
export function weatherOf(date: string): Weather {
  const n = [...date].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 10;
  return n < 2 ? 'rain' : n < 4 ? 'cloud' : 'sun';
}
