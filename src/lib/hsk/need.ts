/**
 * Which words of the learner's sheet a Chinese sentence needs. Used to build the `need` field of the grammar
 * sentences (scripts/build-zh-arrange.ts) and to check the content in tests; the site never loads the big word list.
 *
 * HSK 1–3 words count as known. A sentence with a word outside both lists is `off`: it is never shown.
 */
export interface Lexicon {
  words: Set<string>;
  /** listed words above HSK 3 */
  higher: Set<string>;
  /** words taken as known without being in the sheet (HSK 1–3) */
  basic: Set<string>;
  /** the learner's sheet: word → id */
  sheet: Map<string, string>;
  maxLen: number;
}

/** HSK 1–3 words the source list files elsewhere because of a second use (对, the particle 过, 时 in …时, 不但…而且). */
const ALSO_BASIC = ['对', '过', '时', '不但'];
/** Listed "words" that are only their parts in a sentence (一个人 = 一个 + 人, not 个人 "individual"). */
const NOT_WORDS = ['个人', '做生意'];

/**
 * general: [word, pinyin, HSK 2.0 level, HSK 3.0 level]. Basic = HSK 2.0 levels 1–3, or, for the words HSK 2.0 does
 * not list (说, 天, 吃饭 …), HSK 3.0 levels 1–2. A word of the learner's sheet is never basic: the sheet decides.
 */
export function makeLexicon(general: [string, string, number | null, number | null, ...unknown[]][], sheet: { id: string; hz: string }[]): Lexicon {
  const ids = new Map<string, string>();
  for (const w of sheet) if (!ids.has(w.hz)) ids.set(w.hz, w.id);
  const words = new Set([...general.map((w) => w[0]), ...ids.keys()].filter((w) => !NOT_WORDS.includes(w)));
  const basic = new Set(ALSO_BASIC);
  for (const [w, , v2, v3] of general) if (v2 !== null ? v2 <= 3 : v3 !== null && v3 <= 2) basic.add(w);
  for (const w of ids.keys()) basic.delete(w);
  const higher = new Set(general.filter((w) => w[2] !== null && w[2] > 3 && !basic.has(w[0])).map((w) => w[0]));
  let maxLen = 1;
  for (const w of words) maxLen = Math.max(maxLen, w.length);
  return { words, higher, basic, sheet: ids, maxLen };
}

/** Split a run of Han characters into as few known words as possible; on a tie, the split with more basic words. */
export function segment(lex: Lexicon, run: string): string[] {
  const best: ({ n: number; hard: number; words: string[] } | undefined)[] = [{ n: 0, hard: 0, words: [] }];
  for (let i = 0; i < run.length; i++) {
    const at = best[i];
    if (!at) continue;
    for (let j = i + 1; j <= Math.min(run.length, i + lex.maxLen); j++) {
      const t = run.slice(i, j);
      if (j > i + 1 && !lex.words.has(t)) continue;
      const c = { n: at.n + 1, hard: at.hard + (lex.basic.has(t) ? 0 : 1), words: [...at.words, t] };
      const old = best[j];
      if (!old || c.n < old.n || (c.n === old.n && c.hard < old.hard)) best[j] = c;
    }
  }
  return best[run.length]?.words ?? [];
}

/** A word that is not listed by itself, built only of basic and sheet words (他 + 们). */
function parts(lex: Lexicon, t: string): string[] | null {
  const ways: (string[] | undefined)[] = [[]];
  for (let i = 0; i < t.length; i++) {
    if (!ways[i]) continue;
    for (let j = i + 1; j <= t.length; j++) {
      const s = t.slice(i, j);
      if (s !== t && (lex.basic.has(s) || lex.sheet.has(s))) ways[j] ??= [...ways[i]!, s];
    }
  }
  return ways[t.length] ?? null;
}

export function needOf(lex: Lexicon, sentence: string): { need: string[]; off: string[] } {
  const need = new Set<string>();
  const off: string[] = [];
  const use = (t: string) => {
    if (lex.basic.has(t)) return;
    const id = lex.sheet.get(t);
    if (id) return void need.add(id);
    // a compound of known words (天上, 他们) is known; a listed word of a higher level is not
    const split = !lex.higher.has(t) ? parts(lex, t) : null;
    if (split) split.forEach(use);
    else off.push(t);
  };
  for (const run of sentence.match(/\p{Script=Han}+/gu) ?? []) segment(lex, run).forEach(use);
  return { need: [...need].sort(), off };
}

/** Words are learnt in the sheet's order: the first 100 HSK4 words, then 20 at a time. The last word before a word's group. */
export const groupStart = (index: number) => (index <= 100 ? 100 : 100 + 20 * Math.floor((index - 101) / 20));
