import { expect, it } from 'vitest';
import set1 from '../../content/exercise-sets/set-1.json';
import set2 from '../../content/exercise-sets/set-2.json';

it('has 32 questions per set, unique ids and an answer inside the options', () => {
  for (const set of [set1, set2]) expect(set.parts.flatMap((p) => p.items)).toHaveLength(32);
  const items = [set1, set2].flatMap((s) => s.parts.flatMap((p) => p.items));
  expect(new Set(items.map((i) => i.id)).size).toBe(64);
  for (const i of items) expect(i.o[i.a]).toBeTruthy();
});
