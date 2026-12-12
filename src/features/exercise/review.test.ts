import { expect, it } from 'vitest';
import set1 from '../../../content/exercise-sets/set-1.json';
import set2 from '../../../content/exercise-sets/set-2.json';
import { masteredIds, retryItems, RULES, weakRules } from './review';

const setItems = [set1, set2].flatMap((s) => s.parts.flatMap((p) => p.items));

it('covers every grammar question of both sets with exactly one rule and 3 new sentences', () => {
  const from = RULES.flatMap((r) => r.from);
  expect(new Set(from).size).toBe(from.length);
  for (const s of [set1, set2]) for (const q of s.parts[0]!.items) expect(from).toContain(q.id);
  for (const id of from) expect(setItems.map((q) => q.id)).toContain(id);
  for (const r of RULES) {
    expect(r.items).toHaveLength(3);
    for (const i of r.items) {
      expect(i.o[i.a]).toBeTruthy();
      expect(setItems.map((q) => q.q)).not.toContain(i.q);
    }
  }
});

it('has an analysis for every set question it can bring back', () => {
  for (const r of RULES) expect(Object.keys(r.originals).sort()).toEqual([...r.from].sort());
});

it('retries the missed question first, then new sentences, until the whole round is right', () => {
  const wrong = { 'set1:1': 1 };
  const weak = weakRules(wrong);
  expect(weak.map((r) => r.id)).toEqual(['a-number-of']);
  const asked = retryItems(weak[0]!, wrong);
  expect(asked.map((q) => q.id)).toEqual(['rv-o:set1:1', 'rv:a-number-of:1', 'rv:a-number-of:2', 'rv:a-number-of:3']);
  expect(masteredIds(weak, asked, { ...wrong, 'rv:a-number-of:2': 1 })).toEqual([]);
  expect(masteredIds(weak, asked, wrong)).toContain('set1:1');
});

it('gives a gap-fill question a full sentence when it is retried on its own', () => {
  const [first] = retryItems(weakRules({ 'set1:25': 1 })[0]!, { 'set1:25': 1 });
  expect(first!.q).toContain('Students');
});
