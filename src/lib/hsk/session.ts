import { pinyin } from 'pinyin-pro';
import type { Rating } from '@/lib/srs/sm2';
import type { HskExample, HskWord } from './words';

/**
 * A batch of 10 words is practised in five rounds, like the English review (every word in round 1, then round 2 …):
 *   1. listen → type the characters,
 *   2. read the Vietnamese meaning → type the characters,
 *   3. look at the characters → type exactly those characters,
 *   4. pick the characters that fill the gap in an example (4 choices),
 *   5. type the characters into the gap of another example.
 * A wrong typed answer must be copied correctly before going on. The mistakes decide the next review date.
 */
export type Step = 'listen' | 'meaning' | 'copy' | 'choose' | 'gap';
export const STEPS: Step[] = ['listen', 'meaning', 'copy', 'choose', 'gap'];
export const STEP_INFO: Record<Step, { level: number; title: string; help: string }> = {
  listen: { level: 1, title: 'Nghe → gõ chữ Hán', help: 'Nghe từ rồi gõ đúng chữ Hán.' },
  meaning: { level: 2, title: 'Nghĩa → gõ chữ Hán', help: 'Xem nghĩa tiếng Việt rồi gõ chữ Hán.' },
  copy: { level: 3, title: 'Nhìn chữ → gõ lại', help: 'Nhìn kỹ chữ Hán rồi gõ lại đúng chữ đó.' },
  choose: { level: 4, title: 'Chọn chữ đúng', help: 'Chọn chữ Hán điền vào câu ví dụ.' },
  gap: { level: 5, title: 'Điền chữ vào câu', help: 'Gõ chữ Hán còn thiếu trong câu ví dụ.' },
};

export interface Gap {
  before: string;
  after: string;
  example: HskExample;
}

export interface Card {
  word: HskWord;
  /** level 3: example with the word blanked + 4 options (characters) */
  choose: (Gap & { options: string[]; answer: number }) | null;
  /** level 4: the other example */
  gap: Gap | null;
}

export const hasStep = (c: Card, s: Step) => (s === 'choose' ? Boolean(c.choose) : s === 'gap' ? Boolean(c.gap) : true);

/** Small deterministic PRNG so options do not reshuffle on re-render. */
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: T[], seed: number): T[] {
  const r = rng(seed);
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function splitAt(ex: HskExample, hz: string): Gap | null {
  const i = ex.zh.indexOf(hz);
  if (i < 0) return null;
  return { before: ex.zh.slice(0, i), after: ex.zh.slice(i + hz.length), example: ex };
}

const toneless = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
const readingOf = (hz: string) => toneless(pinyin(hz, { toneType: 'none', type: 'string' }));

/**
 * Three wrong options that look or sound like the answer, so the choice tests the characters, not the meaning:
 * same length and sharing a character first, then same length and same sound, then same length, then any.
 * Never another word that would also fit (same characters).
 */
export function distractors(word: HskWord, pool: HskWord[], seed: number): string[] {
  const hz = word.hz;
  const chars = new Set(hz);
  const sound = readingOf(hz);
  const others = pool.filter((w) => w.hz !== hz && !w.hz.includes(hz) && !hz.includes(w.hz));
  const tiers = [
    others.filter((w) => w.hz.length === hz.length && [...w.hz].some((c) => chars.has(c))),
    others.filter((w) => w.hz.length === hz.length && readingOf(w.hz).slice(0, 2) === sound.slice(0, 2)),
    others.filter((w) => w.hz.length === hz.length),
    others,
  ];
  const picked: string[] = [];
  tiers.forEach((tier, i) => {
    for (const w of shuffle(tier, seed + i * 31)) {
      if (picked.length >= 3) return;
      if (!picked.includes(w.hz)) picked.push(w.hz);
    }
  });
  return picked;
}

export function buildCard(word: HskWord, pool: HskWord[], seed: number): Card {
  const gaps = word.ex.map((e) => splitAt(e, word.hz)).filter((g): g is Gap => Boolean(g));
  // alternate which example is the choice and which the typed gap, so a later review sees them the other way round
  const flip = seed % 2 === 1 && gaps.length > 1;
  const first = flip ? gaps[1] : gaps[0];
  const second = flip ? gaps[0] : gaps[1];
  let choose: Card['choose'] = null;
  if (first) {
    const wrong = distractors(word, pool, seed);
    if (wrong.length >= 2) {
      const options = shuffle([word.hz, ...wrong], seed + 7);
      choose = { ...first, options, answer: options.indexOf(word.hz) };
    }
  }
  // one example only: the typed gap reuses it (the choice came two rounds earlier)
  return { word, choose, gap: second ?? first ?? null };
}

export type Mark = 'right' | 'wrong';

export interface Checked {
  mark: Mark;
  /** why it is wrong, in Vietnamese */
  note: string | null;
}

/** Characters only: spaces, punctuation and full/half width do not matter. */
export const normalizeHan = (s: string) => s.normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu, '');

export function checkTyped(expected: string, typed: string, isWord?: (s: string) => boolean): Checked {
  const t = normalizeHan(typed);
  if (!t) return { mark: 'wrong', note: null };
  if (t === normalizeHan(expected)) return { mark: 'right', note: null };
  if (!/\p{Script=Han}/u.test(t)) return { mark: 'wrong', note: 'Cần gõ chữ Hán (bật bộ gõ tiếng Trung).' };
  // the usual mistake when typing pinyin: right sound, wrong candidate picked
  if (readingOf(t) === readingOf(expected)) {
    if (isWord?.(t) && pinyin(t) === pinyin(normalizeHan(expected))) return { mark: 'right', note: `“${t}” cũng đọc như vậy — từ cần gõ là ${expected}.` };
    return { mark: 'wrong', note: 'Đúng âm nhưng sai chữ — nhìn kỹ mặt chữ.' };
  }
  return { mark: 'wrong', note: null };
}

/** Same rules as the English review: all right → Good (Easy once well known), one miss → Hard, two or more → Again. */
export function ratingFor(marks: Mark[], repetitions: number): Rating {
  const misses = marks.filter((m) => m === 'wrong').length;
  if (misses >= 2) return 'again';
  if (misses === 1) return marks.length === 1 ? 'again' : 'hard';
  return repetitions >= 3 ? 'easy' : 'good';
}
