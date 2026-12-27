import { answersOf, loadGap, piecesOf, type GapItem } from './gap';
import { shuffle } from './session';

/**
 * The "In context" step of the Chinese typing practice: read a short passage as in the HSK reading test and choose the word
 * that fits. The first 200 HSK4 words have a passage of their own (content/zh/choice.txt), whose wrong choices only the whole
 * passage rules out; the others use a sentence of "Đục lỗ" and its checked box. Both keep to the words learnt so far.
 */
export interface Choice {
  /** the passage; the word in brackets is the gap */
  zh: string;
  py: string;
  vi: string;
  /** the wrong choices */
  more: string[];
  /** the clue in the passage, in Vietnamese */
  why?: string;
}
export type ChoiceBank = Map<string, Choice>;

/** Sentences of "Đục lỗ" as one-gap questions: the easiest one (last word learnt earliest) for each word. */
export function choicesFromGap(items: GapItem[]): ChoiceBank {
  const out: ChoiceBank = new Map();
  const last = (it: GapItem) => it.need[it.need.length - 1] ?? '';
  const usable = items.filter((it) => it.more.length >= 3).sort((a, b) => last(a).localeCompare(last(b)));
  for (const it of usable)
    for (const w of answersOf(it)) {
      if (out.has(w)) continue;
      const zh = piecesOf(it)
        .map((p) => (p.t === 'txt' ? p.v : p.w === w ? `[${w}]` : p.w))
        .join('');
      out.set(w, { zh, py: it.py, vi: it.vi, more: it.more.slice(0, 3) });
    }
  return out;
}

let bank: Promise<ChoiceBank> | null = null;
export function loadChoices(): Promise<ChoiceBank> {
  bank ??= Promise.all([import('../../../content/zh/choice.json'), loadGap()])
    .then(([m, gap]) => new Map([...choicesFromGap(gap), ...Object.entries(m.default.items as Record<string, Choice>)]))
    .catch((e: unknown) => {
      bank = null;
      throw e;
    });
  return bank;
}

/** The four choices, in an order that changes from one practice to the next. */
export const optionsOf = (word: string, c: Choice, seed = Math.floor(Math.random() * 1e9)) => shuffle([word, ...c.more], seed);
