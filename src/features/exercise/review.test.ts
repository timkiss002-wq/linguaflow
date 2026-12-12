import { expect, it } from 'vitest';
import set1 from '../../../content/exercise-sets/set-1.json';
import set2 from '../../../content/exercise-sets/set-2.json';
import { masteredRules, RULES, weakRules } from './review';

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

it('keeps a rule weak until all its practice sentences are right', () => {
  const weak = weakRules({ 'set1:1': 1 });
  expect(weak.map((r) => r.id)).toEqual(['a-number-of']);
  expect(masteredRules(weak, { 'rv:a-number-of:2': 1 })).toEqual([]);
  expect(masteredRules(weak, { 'set1:1': 1 })).toEqual(weak);
});
