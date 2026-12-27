import { shuffle } from './session';

/**
 * The "In context" step of the Chinese typing practice: read a short passage as in the HSK reading test and choose the word
 * that fits. Each of the 600 HSK4 words has a passage (content/zh/choice.txt), whose wrong choices only the whole passage
 * rules out. Passages and choices keep to the words learnt by the time the word is learnt.
 */
export interface Choice {
  /** the passage; the word in brackets is the gap */
  zh: string;
  py: string;
  vi: string;
  /** the wrong choices */
  more: string[];
  /** the clue in the passage, in Vietnamese */
  why: string;
}
export type ChoiceBank = Map<string, Choice>;

let bank: Promise<ChoiceBank> | null = null;
export function loadChoices(): Promise<ChoiceBank> {
  bank ??= import('../../../content/zh/choice.json')
    .then((m) => new Map(Object.entries(m.default.items as Record<string, Choice>)))
    .catch((e: unknown) => {
      bank = null;
      throw e;
    });
  return bank;
}

/** The four choices, in an order that changes from one practice to the next. */
export const optionsOf = (word: string, c: Choice, seed = Math.floor(Math.random() * 1e9)) => shuffle([word, ...c.more], seed);
