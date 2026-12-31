/**
 * Which words of the road (content/zh/hsk3–5.json) a Chinese sentence needs. Used to build the `need` field of the gap-fill and
 * grammar sentences (scripts/) and to check the content in tests; the site never loads the big word lists.
 *
 * Words the learner knew before (content/zh/base.json) are free to use. A sentence with a word that is neither known nor in the
 * road is `off`: it is never shown.
 */
export interface Lexicon {
  words: Set<string>;
  /** words of the exam list that are neither known nor in the road (HSK6 and up): never split into known parts */
  higher: Set<string>;
  /** words taken as known */
  basic: Set<string>;
  /** the road: word → id */
  road: Map<string, string>;
  maxLen: number;
}

/** Listed "words" that are only their parts in the sentences here (一个人 = 一个 + 人, not 个人 "individual"; 把手机 = 把 + 手机). */
const NOT_WORDS = '个人 做生意 才能 次要 穿着 看好 天下 着手 穿过 不下 学会 都会 一面 也好 一身 一道 流血 别看 要好 真是 好说 不当 把手 机关 得了 上下 月光 别说'.split(' ');

/** Word lists used to find the word borders: any list, the exam's own list, the known words and the road. */
export interface WordLists {
  /** content/hsk-words.json: [word, …] */
  general: [string, ...unknown[]][];
  /** content/zh/syllabus.json: level → words of the exam, separated by spaces */
  syllabus: Record<string, string>;
  /** content/zh/base.json */
  base: { words: string };
  road: { id: string; hz: string }[];
}

export function makeLexicon({ general, syllabus, base, road }: WordLists): Lexicon {
  const ids = new Map(road.map((w) => [w.hz, w.id]));
  const exam = Object.entries(syllabus).flatMap(([level, list]) => (level.startsWith('$') ? [] : list.split(' ')));
  const basic = new Set(base.words.split(' '));
  // 上下 is in the road, but 晚上下雨 is not about it
  const words = new Set([...general.map((w) => w[0]), ...exam, ...ids.keys(), ...basic].filter((w) => !NOT_WORDS.includes(w)));
  const higher = new Set(exam.filter((w) => words.has(w) && !basic.has(w) && !ids.has(w)));
  let maxLen = 1;
  for (const w of words) maxLen = Math.max(maxLen, w.length);
  return { words, higher, basic, road: ids, maxLen };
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

/** A word that is not in the exam list by itself, built only of known words and words of the road (他 + 们). */
function parts(lex: Lexicon, t: string): string[] | null {
  const ways: (string[] | undefined)[] = [[]];
  for (let i = 0; i < t.length; i++) {
    if (!ways[i]) continue;
    for (let j = i + 1; j <= t.length; j++) {
      const s = t.slice(i, j);
      if (s !== t && (lex.basic.has(s) || lex.road.has(s))) ways[j] ??= [...ways[i]!, s];
    }
  }
  return ways[t.length] ?? null;
}

export function needOf(lex: Lexicon, sentence: string): { need: string[]; off: string[] } {
  const need = new Set<string>();
  const off: string[] = [];
  const use = (t: string) => {
    if (lex.basic.has(t)) return;
    const id = lex.road.get(t);
    if (id) return void need.add(id);
    // a compound of known words (天上, 他们) is known; a listed word of a higher level is not
    const split = !lex.higher.has(t) ? parts(lex, t) : null;
    if (split) split.forEach(use);
    else off.push(t);
  };
  for (const run of sentence.match(/\p{Script=Han}+/gu) ?? []) segment(lex, run).forEach(use);
  return { need: [...need].sort(), off };
}
