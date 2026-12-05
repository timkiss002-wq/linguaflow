import { TOPICS, type SpeakLine, type SpeakSection, type SpeakTopic } from '.';

/**
 * "Học thuộc · chữ biến mất dần" (progressive deletion): the model answer is shown in full, then more and more of it
 * is hidden each round — 30 %, 60 %, only first letters, only the outline — while the learner says it aloud from
 * memory. A hidden word can be peeked at (counted). The rounds hide the same words in the same order, content
 * words first, so each round builds on the one before.
 */

export interface Round {
  n: number;
  name: string;
  /** share of words hidden (0 – 1); 'initials' shows only first letters; 'outline' shows only the outline */
  hide: number | 'initials' | 'outline';
}
export const ROUNDS: Round[] = [
  { n: 1, name: 'Đọc to câu mẫu đầy đủ', hide: 0 },
  { n: 2, name: 'Ẩn 30% — nói cả câu, nhớ chữ bị ẩn', hide: 0.3 },
  { n: 3, name: 'Ẩn 60%', hide: 0.6 },
  { n: 4, name: 'Chỉ còn chữ cái đầu', hide: 'initials' },
  { n: 5, name: 'Chỉ còn dàn ý — nói lại cả câu trả lời', hide: 'outline' },
];

/** An answer to learn by heart: one Part 1 / Part 3 question, or the whole Part 2 (its 3 parts together). */
export interface Unit {
  id: string;
  topic: SpeakTopic;
  part: 1 | 2 | 3;
  title: string;
  lines: SpeakLine[];
  outline: string[];
}

export function unitsOf(topic: SpeakTopic): Unit[] {
  const p2 = topic.sections.filter((s) => s.part === 2);
  const one = (s: SpeakSection): Unit => ({ id: s.id, topic, part: s.part, title: s.question, lines: s.lines, outline: s.outline });
  return [
    ...topic.sections.filter((s) => s.part === 1).map(one),
    ...(p2.length ? [{ id: 'p2', topic, part: 2 as const, title: `Part 2 · ${topic.cue}`, lines: p2.flatMap((s) => s.lines), outline: p2.flatMap((s) => s.outline) }] : []),
    ...topic.sections.filter((s) => s.part === 3).map(one),
  ];
}
export const unitById = (topicId: string, unitId: string) => {
  const t = TOPICS.find((x) => x.id === topicId);
  return t ? unitsOf(t).find((u) => u.id === unitId) : undefined;
};

const FUNCTION_WORDS = new Set(
  'a an the i you he she it we they me him her us them my your his its our their is are was were be been am to of in on at for with and or but so as by from that this these those which who what when where how there here do does did have has had will would can could not no it\'s i\'m'.split(' '),
);
const clean = (w: string) => w.toLowerCase().replace(/[^a-z']/g, '');

/** Word positions in the order they disappear: content words first, then the rest; fixed for a given seed. */
export function hideOrder(words: string[], seed: string): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = (i: number) => {
    let x = Math.imul(h ^ (i + 1) * 2654435761, 2246822519) >>> 0;
    x ^= x >>> 13;
    return x / 4294967296;
  };
  return words
    .map((w, i) => ({ i, fn: FUNCTION_WORDS.has(clean(w)) || !/[a-z0-9]/i.test(w), r: rnd(i) }))
    .filter((x) => /[a-z0-9]/i.test(words[x.i]!))
    .sort((a, b) => Number(a.fn) - Number(b.fn) || a.r - b.r)
    .map((x) => x.i);
}

export type Piece = { text: string; hidden: boolean };

/** A sentence for a round: each word either shown or hidden (punctuation always shown). */
export function maskSentence(sentence: string, round: Round, seed: string): Piece[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  if (round.hide === 'initials')
    return words.map((w) => ({ text: w.replace(/^([^A-Za-z0-9]*[A-Za-z0-9])([A-Za-z0-9']*)(.*)$/, (_m, a: string, b: string, c: string) => a + '_'.repeat(b.length) + c), hidden: false }));
  if (round.hide === 'outline' || round.hide === 0) return words.map((w) => ({ text: w, hidden: false }));
  const order = hideOrder(words, seed);
  const hidden = new Set(order.slice(0, Math.round(order.length * round.hide)));
  return words.map((w, i) => ({ text: w, hidden: hidden.has(i) }));
}

/** "beaches." → { word: "beaches", tail: "." } so a blank keeps its punctuation. */
export const splitTail = (w: string) => {
  const m = w.match(/^(.*?)([^A-Za-z0-9']*)$/);
  return { word: m?.[1] ?? w, tail: m?.[2] ?? '' };
};

/* ---------- progress (this browser) ---------- */

interface Done {
  at: string;
  /** peeks in the round with the most hidden words, the last time all 5 rounds were done */
  peeks: number;
  times: number;
}
const KEY = 'speaking:memorize:v1';
const read = (): Record<string, Done> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Done>;
  } catch {
    return {};
  }
};
export const memorizedOf = (topicId: string, unitId: string) => read()[`${topicId}:${unitId}`];
export function saveMemorized(topicId: string, unitId: string, peeks: number) {
  const all = read();
  const k = `${topicId}:${unitId}`;
  all[k] = { at: new Date().toISOString(), peeks, times: (all[k]?.times ?? 0) + 1 };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}
