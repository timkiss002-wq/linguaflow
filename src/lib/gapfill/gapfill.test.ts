import { beforeEach, describe, expect, it } from 'vitest';
import { addDays } from '@/lib/roadmap/plan';
import { STRUCTURES, blanksOf, choose, empty, isRight, nextCard, normalise, type Store } from '.';

/** Answer every sentence of a day's set: `right(id)` says which ones are right on the first try. */
function answer(s: Store, date: string, ids: string[], right: (id: string) => boolean): Store {
  const cards = { ...s.cards };
  for (const id of ids) cards[id] = nextCard(cards[id], right(id), date);
  return { ...s, cards };
}

describe('gap-fill sentences', () => {
  beforeEach(() => localStorage.clear());

  it('has 8 structures in the learning order, each with theory and 40 sentences of 2+ blanks', () => {
    expect(STRUCTURES.map((s) => s.id)).toEqual(['complex', 'relative', 'conditionals', 'gerund', 'participle', 'notonly', 'sothat', 'despite']);
    for (const st of STRUCTURES) {
      expect(st.formulas.length, st.id).toBeGreaterThan(0);
      expect(st.items.length, st.id).toBe(40);
      expect(st.items.some((it) => it.kind === 'W') && st.items.some((it) => it.kind === 'S'), st.id).toBe(true);
      for (const it of st.items) {
        expect(blanksOf(it).length, it.id).toBeGreaterThanOrEqual(2);
        expect(blanksOf(it).every((b) => b.a.length > 0 && b.a.every(Boolean)), it.id).toBe(true);
      }
    }
    // the theory never gives away a sentence of the bank
    const sentences = STRUCTURES.flatMap((s) => s.items.map((it) => it.parts.map((p) => (typeof p === 'string' ? p : p.a[0])).join('').toLowerCase()));
    for (const st of STRUCTURES)
      for (const line of [...st.formulas, ...st.notes, ...st.examples]) for (const full of sentences) expect(line.toLowerCase().includes(full.slice(0, 30)), line).toBe(false);
    // lots of collocations, plus verb forms and word forms
    const types = STRUCTURES.flatMap((s) => s.items.flatMap(blanksOf)).map((b) => b.t);
    for (const t of ['c', 'v', 'f']) expect(types.filter((x) => x === t).length, t).toBeGreaterThan(150);
  });

  it('checks answers ignoring case, spaces, curly quotes, final punctuation and contractions', () => {
    const b = { t: 'v' as const, a: ['do not get', "don't get"] };
    expect(isRight(b, '  Do   not get. ')).toBe(true);
    expect(isRight(b, 'don’t get')).toBe(true);
    expect(isRight(b, 'doesnt get')).toBe(false);
    expect(isRight(b, '')).toBe(false);
    expect(normalise("won't")).toBe('will not');
    expect(isRight({ t: 'c', a: ['substantial', 'significant'] }, 'Significant')).toBe(true);
  });

  it('opens the structures one by one, a new one only on a later day once all sentences of the one before were given', () => {
    let s = empty();
    const day1 = '2026-12-07';
    const r1 = choose(s, day1, false);
    expect(r1.set.opened).toBe('complex');
    expect(r1.set.fresh).toHaveLength(10);
    expect(r1.set.ids).toHaveLength(10);
    s = answer(r1.store, day1, r1.set.ids, (id) => !id.endsWith('1')); // a few wrong

    const day2 = addDays(day1, 1);
    const r2 = choose(s, day2, false);
    expect(r2.set.opened).toBeUndefined(); // complex is not finished yet
    expect(r2.set.fresh.every((id) => id.startsWith('complex-'))).toBe(true);
    // the wrong ones of yesterday come back
    for (const id of r1.set.ids.filter((x) => x.endsWith('1'))) expect(r2.set.ids).toContain(id);
    expect(r2.set.ids).toHaveLength(10);
    s = answer(r2.store, day2, r2.set.ids, () => true);

    // the next structure opens once all 40 sentences of the first one were given
    let date = addDays(day2, 1);
    let next = choose(s, date, false);
    while (!next.set.opened) {
      s = answer(next.store, date, next.set.ids, () => true);
      date = addDays(date, 1);
      next = choose(s, date, false);
    }
    expect(next.set.opened).toBe('relative');
    expect(next.set.fresh.every((id) => id.startsWith('relative-'))).toBe(true);
    // the sentences of the first structure keep coming back: reviews are part of every day
    expect(next.set.ids.some((id) => id.startsWith('complex-'))).toBe(true);
    expect(new Set(next.set.ids).size).toBe(next.set.ids.length);
  });

  it('never gives a sentence as new twice, and runs through every structure', () => {
    let s = empty();
    let date = '2026-12-07';
    const seen = new Set<string>();
    for (let d = 0; d < 70; d++) {
      const { set, store } = choose(s, date, false);
      for (const id of set.fresh) {
        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
      expect(set.ids.length, date).toBeLessThanOrEqual(10);
      s = answer(store, date, set.ids, (id) => id.length % 3 !== 0);
      date = addDays(date, 1);
    }
    expect(seen.size).toBe(320);
    expect(s.opened.map((o) => o.id)).toEqual(STRUCTURES.map((x) => x.id));
  });

  it('spaces the reviews: wrong → tomorrow, right → 2, 4, 7, 15, 30 days', () => {
    const d = '2026-12-07';
    let c = nextCard(undefined, false, d);
    expect(c.due).toBe('2026-12-08');
    c = nextCard(c, true, '2026-12-08');
    expect(c.due).toBe('2026-12-10');
    c = nextCard(c, true, '2026-12-10');
    expect(c.due).toBe('2026-12-14');
    c = nextCard(c, false, '2026-12-14');
    expect(c).toMatchObject({ box: 0, due: '2026-12-15', wrong: 2, seen: 4 });
  });

  it('weekend review: only the sentences due, no new structure', () => {
    let s = empty();
    const r = choose(s, '2026-12-07', false);
    s = answer(r.store, '2026-12-07', r.set.ids, (id) => id !== 'complex-2');
    const w = choose(s, '2026-12-08', true);
    expect(w.set).toMatchObject({ ids: ['complex-2'], fresh: [], review: true });
    expect(w.store.opened).toHaveLength(1);
  });
});
