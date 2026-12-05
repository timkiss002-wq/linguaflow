import { describe, expect, it } from 'vitest';
import { METHODS, TOPICS, checkDictation, checkSpeakTranslation, dictationRate, shuffleOutline } from '.';

describe('Speaking content', () => {
  it('has the person (volunteer) and object (computer) topics, Part 2 and Part 3, every Part 3 thinking method used', () => {
    expect(TOPICS.map((t) => t.id)).toEqual(['person-volunteer', 'education-business', 'city-danang', 'object-computer', 'event-food-festival']);
    for (const t of TOPICS) {
      expect(t.sections.filter((s) => s.part === 1).length, t.id).toBeGreaterThanOrEqual(4);
      expect(t.sections.filter((s) => s.part === 2).length, t.id).toBe(3);
      expect(t.sections.filter((s) => s.part === 2).some((s) => s.lines.some((l) => l.emo?.length)), t.id).toBe(true);
      expect(t.sections.filter((s) => s.part === 3).length, t.id).toBeGreaterThanOrEqual(5);
      for (const s of t.sections) {
        expect(METHODS[s.method], s.id).toBeDefined();
        expect(s.outline.length, s.id).toBeGreaterThanOrEqual(2);
        if (s.part === 3) expect(s.why?.length, s.id).toBeGreaterThan(10);
        for (const l of s.lines) {
          expect(checkDictation(l, l.en[0]!).isCorrect, l.en[0]).toBe(true);
          expect(checkSpeakTranslation(l, l.en[0]!).ok, l.en[0]).toBe(true);
          expect(l.vi.length).toBeGreaterThan(5);
        }
      }
    }
    const used = new Set(TOPICS.flatMap((t) => t.sections.filter((s) => s.part === 3).map((s) => s.method)));
    for (const m of ['essence', 'aspects', 'compare', 'counter', 'example', 'predict', 'cause']) expect(used.has(m as never), m).toBe(true);
  });

  it('plays dictation at 0.7 × the usual speed and shuffles the outline away from the right order', () => {
    expect(dictationRate(1)).toBe(0.7);
    expect(dictationRate(0.5)).toBe(0.5);
    const xs = ['a', 'b', 'c', 'd'];
    expect(shuffleOutline(xs, 'k')).not.toEqual(xs);
    expect([...shuffleOutline(xs, 'k')].sort()).toEqual(xs);
  });

  it('a wrong word fails the dictation but a missing full stop does not', () => {
    const l = TOPICS[0]!.sections.find((s) => s.id === 'p2a')!.lines[0]!;
    expect(checkDictation(l, 'I would like to talk about Minh who is the leader of a volunteer group').isCorrect).toBe(true);
    expect(checkDictation(l, 'I would like to talk about Minh who is the leader of a football team').isCorrect).toBe(false);
  });
});
