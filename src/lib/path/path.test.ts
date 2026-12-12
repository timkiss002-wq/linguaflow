// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { NEW_WORDS, TARGET } from '@/lib/roadmap/plan';
import { CHAPTERS, GRAMMAR_CHAPTERS, MOCK_START, VOCAB_CHAPTERS, saveTest, testItems, trackState } from '.';

afterEach(() => localStorage.clear());

it('starts both tracks at 0 % with only the first chapter open', () => {
  for (const chapters of [GRAMMAR_CHAPTERS, VOCAB_CHAPTERS]) {
    const t = trackState(chapters);
    expect(t.pct).toBe(0);
    expect(t.chapters.map((c) => c.state).slice(0, 3)).toEqual(['current', 'locked', 'locked']);
  }
});

it('opens the next chapter only when the test reaches the pass mark', () => {
  const [first, second] = GRAMMAR_CHAPTERS;
  expect(saveTest(first!.id, 5, 12)).toBe(false);
  expect(trackState(GRAMMAR_CHAPTERS).current?.id).toBe(first!.id);
  expect(saveTest(first!.id, 6, 12)).toBe(true);
  expect(trackState(GRAMMAR_CHAPTERS).current?.id).toBe(second!.id);
});

it('has a full test for every chapter, with the answer among different options', () => {
  for (const c of CHAPTERS) {
    const items = testItems(c, () => 0.42);
    expect(items.length, c.id).toBeGreaterThanOrEqual(c.track === 'grammar' ? 12 : Math.min(20, c.words!.length));
    for (const q of items) {
      expect(q.o[q.a], q.id).toBeTruthy();
      expect(new Set(q.o).size, q.id).toBe(q.o.length);
    }
  }
});

it('teaches every word once and keeps the mock-test weeks free of grammar chapters', () => {
  expect(VOCAB_CHAPTERS.flatMap((c) => c.words!)).toHaveLength(NEW_WORDS.length);
  expect(GRAMMAR_CHAPTERS.at(-1)!.due < MOCK_START).toBe(true);
  for (const c of CHAPTERS) expect(c.due < TARGET).toBe(true);
});
