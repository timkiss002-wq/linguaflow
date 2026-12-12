import data from '../../../content/exercise-sets/grammar-review.json';

export type GrammarRule = (typeof data.rules)[number];
export const RULES: GrammarRule[] = data.rules;

/** A rule is weak while one of its set questions, or one of its practice questions, was last answered wrong. */
export function weakRules(wrong: Record<string, number>): GrammarRule[] {
  return RULES.filter((r) => [...r.from, ...r.items.map((i) => i.id)].some((id) => id in wrong));
}

/** Rules whose practice questions are all right on the first try: their set questions can leave the wrong list. */
export function masteredRules(practised: GrammarRule[], wrong: Record<string, number>): GrammarRule[] {
  return practised.filter((r) => r.items.every((i) => !(i.id in wrong)));
}
