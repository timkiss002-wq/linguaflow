import { describe, expect, it } from 'vitest';
import { STRUCTURES } from '@/lib/grammar/structures';
import { addDays } from '@/lib/roadmap/plan';
import { mergeProgress, SYNCED_KEYS } from '@/lib/sync/merge';
import { anotherQuestion, CAFE_KEY, EMPTY, lightAt, PAPER, parseCafe, PEOPLE_OF, piecesOf, questionById, questionOf, QUESTIONS, said, weatherOf, weekOf, withAnswer, type CafeStore } from '.';

const empty = parseCafe(null);
const at = (date: string, hour = 9) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).toISOString();
const DAY = '2027-01-02';

describe('the questions', () => {
  it('have one gap, a clue, an explanation for every option, and a topic with a page of its own', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      const pieces = piecesOf(q.s);
      const right = q.o[q.a]!;
      expect(pieces.filter((p) => p.t === 'gap').map((p) => p.v), q.id).toEqual([right]);
      expect(pieces.some((p) => p.t === 'clue'), q.id).toBe(true);
      expect(said(q.s), q.id).toBe(pieces.map((p) => p.v).join(''));
      expect(new Set(q.o).size, q.id).toBe(3);
      expect(Object.keys(q.no).sort(), q.id).toEqual(q.o.filter((o) => o !== right).sort());
      expect(right, q.id).not.toBe(EMPTY);
      for (const text of [q.vi, q.key, q.why, q.forms[0], ...q.more, ...Object.values(q.no)]) expect(text?.length, q.id).toBeGreaterThan(3);
      expect(PEOPLE_OF[q.who], q.id).toBeDefined();
    }
  });
  it('cover every structure of the grammar book, and the right answer is not always in the same place', () => {
    expect(new Set(QUESTIONS.map((q) => q.topic))).toEqual(new Set(STRUCTURES.map((s) => s.id)));
    for (const place of [0, 1, 2]) expect(QUESTIONS.filter((q) => q.a === place).length).toBeGreaterThan(QUESTIONS.length / 5);
  });
  it('are followed by those of the structures, which have a gap too', () => {
    expect(PAPER.length).toBeGreaterThan(150);
    for (const q of PAPER) expect(piecesOf(q.s).filter((p) => p.t === 'gap').map((p) => p.v), q.id).toEqual([q.o[q.a]]);
  });
});

describe('one question a day', () => {
  it('stays the same all day and is new, from somebody else, the day after', () => {
    let s: CafeStore = empty;
    const met = new Set<string>();
    let before: string | undefined;
    for (let i = 0; i < QUESTIONS.length; i++) {
      const date = addDays(DAY, i);
      const q = questionOf(s, date);
      expect(met.has(q.id), date).toBe(false);
      expect(q.who, date).not.toBe(before);
      met.add(q.id);
      before = q.who;
      s = withAnswer(s, date, q.id, i % 3 !== 0, at(date));
      expect(questionOf(s, date).id).toBe(q.id);
    }
    // all asked: the paper goes on
    expect(questionOf(s, addDays(DAY, QUESTIONS.length)).id).toMatch(/^st:/);
  });
  it('goes with the calendar: a day without an answer is not made up for', () => {
    expect(questionOf(empty, addDays(DAY, 3)).id).not.toBe(questionOf(empty, DAY).id);
    expect(questionOf(empty, addDays(DAY, 3)).id).toBe(QUESTIONS[3]!.id);
  });
  it('keeps the first answer of the day on the card, whatever comes after it', () => {
    const q = questionOf(empty, DAY);
    let s = withAnswer(empty, DAY, q.id, false, at(DAY, 8));
    s = withAnswer(s, DAY, anotherQuestion(s, DAY, q).id, true, at(DAY, 9));
    expect(s.days[DAY]).toEqual({ q: q.id, ok: false, at: at(DAY, 8) });
    expect(weekOf(s, DAY).find((d) => d.state === 'today')).toMatchObject({ date: DAY, ok: false, q: { id: q.id } });
  });
  it('shows the week from Monday to Sunday', () => {
    const week = weekOf(empty, '2027-01-03');
    expect(week.map((d) => d.date)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(week.at(-1)!.state).toBe('today');
  });
});

describe('another question', () => {
  it('is always a new one, and leaves the questions of the coming days alone', () => {
    let s: CafeStore = empty;
    const coming = Array.from({ length: 40 }, (_, i) => questionOf(empty, addDays(DAY, i)).id);
    let q = questionOf(s, DAY);
    s = withAnswer(s, DAY, q.id, true, at(DAY));
    for (let i = 0; i < 45; i++) {
      const next = anotherQuestion(s, DAY, q);
      expect(s.seen[next.id], next.id).toBeUndefined();
      expect(coming).not.toContain(next.id);
      expect(next.who).not.toBe(q.who);
      s = withAnswer(s, DAY, next.id, true, at(DAY));
      q = next;
    }
  });
  it('brings back what was wrong, but not on the same day', () => {
    const q = questionOf(empty, DAY);
    const s = withAnswer(empty, DAY, q.id, false, at(DAY));
    expect(anotherQuestion(s, DAY, q).id).not.toBe(q.id);
    const tomorrow = addDays(DAY, 1);
    const then = withAnswer(s, tomorrow, questionOf(s, tomorrow).id, true, at(tomorrow));
    const again = anotherQuestion(then, tomorrow, questionOf(then, tomorrow));
    expect(again.id).toBe(q.id);
    expect(anotherQuestion(withAnswer(then, tomorrow, again.id, true, at(tomorrow)), tomorrow, again).id).not.toBe(q.id);
  });
  it('never runs out', () => {
    let s: CafeStore = empty;
    for (const q of [...QUESTIONS, ...PAPER]) s = withAnswer(s, DAY, q.id, true, at(DAY, 7));
    const now = questionOf(s, DAY);
    expect(anotherQuestion(s, DAY, now).id).not.toBe(now.id);
  });
});

describe('what is kept', () => {
  it('is copied to the account, and two devices are joined', () => {
    expect(SYNCED_KEYS).toContain(CAFE_KEY);
    const [a, b] = [QUESTIONS[0]!.id, QUESTIONS[1]!.id];
    const phone = withAnswer(empty, DAY, a, false, at(DAY, 8));
    const laptop = withAnswer(empty, addDays(DAY, 1), b, true, at(addDays(DAY, 1)));
    expect(mergeProgress(phone as never, laptop as never)).toEqual({ days: { ...phone.days, ...laptop.days }, seen: { ...phone.seen, ...laptop.seen } });
  });
  it('is empty when it cannot be read, and an unknown question is passed over', () => {
    expect(parseCafe('{')).toEqual({ days: {}, seen: {} });
    expect(questionById('gone-1')).toBeUndefined();
    expect(questionOf({ days: { [DAY]: { q: 'gone-1', ok: true, at: at(DAY) } }, seen: {} }, DAY).id).toBe(QUESTIONS[0]!.id);
  });
});

describe('the café', () => {
  it('follows the clock', () => {
    expect([4, 7, 12, 17, 20].map(lightAt)).toEqual(['night', 'morning', 'day', 'dusk', 'night']);
  });
  it('has the same sky all day, and not the same one every day', () => {
    const sky = Array.from({ length: 200 }, (_, i) => weatherOf(addDays(DAY, i)));
    expect(weatherOf(DAY)).toBe(sky[0]);
    for (const w of ['sun', 'cloud', 'rain']) expect(sky.filter((x) => x === w).length).toBeGreaterThan(20);
    expect(sky.filter((x) => x === 'sun').length).toBeGreaterThan(90);
  });
});
