import { shuffle } from './session';

/**
 * Reading questions in the style of the HSK 4 paper: a short passage, a ★ question and three answers. Used by "In context" of
 * the Chinese typing practice and by step 2 of "Ôn tập". Every HSK3–4 word of the road has one (content/zh/choice.txt), some HSK5
 * words have theirs already (choice5.txt), and so have words learnt from the list before HSK 3.0 (choice-old.txt). The right answer
 * says it in other words, and nothing in it is beyond the words learnt by the time the word is learnt.
 */
export interface Choice {
  /** the passage; the word being learnt is in brackets */
  zh: string;
  py: string;
  vi: string;
  /** the ★ question */
  ask: string;
  right: string;
  wrong: string[];
  /** what in the passage gives the answer, in Vietnamese */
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

/** The answers A, B, C, in an order that changes from one practice to the next. */
export const optionsOf = (c: Choice, seed = Math.floor(Math.random() * 1e9)) => shuffle([c.right, ...c.wrong], seed);
