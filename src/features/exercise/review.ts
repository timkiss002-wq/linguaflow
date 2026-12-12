import set1 from '../../../content/exercise-sets/set-1.json';
import set2 from '../../../content/exercise-sets/set-2.json';
import data from '../../../content/exercise-sets/grammar-review.json';
import type { Mcq } from '@/lib/practice-daily';

export type GrammarRule = (typeof data.rules)[number];
export const RULES: GrammarRule[] = data.rules;

const SET_ITEMS = new Map([set1, set2].flatMap((s) => s.parts.flatMap((p) => p.items)).map((i) => [i.id, i]));

/** Retry copies of set questions have their own id, so the original stays "wrong" until the whole rule is right. */
const retryId = (id: string) => `rv-o:${id}`;

const idsOf = (r: GrammarRule) => [...r.from, ...r.from.map(retryId), ...r.items.map((i) => i.id)];

/** A rule is weak while one of its set questions, or one of its retry questions, was last answered wrong. */
export function weakRules(wrong: Record<string, number>): GrammarRule[] {
  return RULES.filter((r) => idsOf(r).some((id) => id in wrong));
}

/** A rule's retry round: the very questions answered wrong (with a full analysis) first, then new sentences. */
export function retryItems(r: GrammarRule, wrong: Record<string, number>): Mcq[] {
  const originals: Record<string, { w: string; q?: string } | undefined> = r.originals;
  const missed = r.from
    .filter((id) => id in wrong || retryId(id) in wrong)
    .map((id) => {
      const item = SET_ITEMS.get(id)!;
      return { ...item, id: retryId(id), label: `Câu bạn đã làm sai · ${r.title}`, q: originals[id]?.q ?? item.q, w: originals[id]?.w ?? item.w };
    });
  return [...missed, ...r.items];
}

/** Rules whose whole retry round is right on the first try: everything about them can leave the wrong list. */
export function masteredIds(practised: GrammarRule[], asked: Mcq[], wrong: Record<string, number>): string[] {
  return practised.filter((r) => asked.filter((q) => idsOf(r).includes(q.id)).every((q) => !(q.id in wrong))).flatMap((r) => idsOf(r));
}
