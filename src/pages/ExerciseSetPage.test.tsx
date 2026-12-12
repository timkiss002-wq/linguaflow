import { expect, it } from 'vitest';
import set from '../../content/exercise-sets/set-1.json';

it('has 32 questions with unique ids and an answer inside the options', () => {
  const items = set.parts.flatMap((p) => p.items);
  expect(items).toHaveLength(32);
  expect(new Set(items.map((i) => i.id)).size).toBe(32);
  for (const i of items) expect(i.o[i.a]).toBeTruthy();
});
