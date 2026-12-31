import { existsSync, readdirSync } from 'node:fs';
import { afterEach, expect, it } from 'vitest';
import { LESSONS, SESSIONS, isNearly, isOverLimit, isRight, lineAt, listeningDone, numbersOf, openDay, readStore, record, rightAnswer, rubricOf, trapStats, type Question } from '.';

afterEach(() => localStorage.clear());
const segments = SESSIONS.flatMap((s) => s.segments);
const gap = (...accept: string[]): Question => ({ kind: 'gap', before: '', after: '', accept });

it('has four lessons for each part, five questions a half, numbered as in the test', () => {
  for (const part of [1, 2, 3, 4] as const) expect(LESSONS.filter((l) => l.part === part)).toHaveLength(4);
  for (const s of SESSIONS) {
    const from = (s.lesson.part - 1) * 10 + (s.half - 1) * 5;
    expect(s.segments.flatMap((g) => g.numbers), s.id).toEqual([1, 2, 3, 4, 5].map((n) => from + n));
    expect(numbersOf(s.segments)).toBe(`${from + 1}–${from + 5}`);
  }
});

it('asks in each part what the test asks there', () => {
  const kinds = (part: number) => new Set(SESSIONS.filter((s) => s.lesson.part === part).map((s) => s.paper.kind));
  expect([...kinds(1)].every((k) => k === 'form' || k === 'notes')).toBe(true);
  expect([...kinds(4)]).toEqual(['notes']);
  expect(kinds(2)).toEqual(new Set(['choice', 'match', 'map']));
  expect(kinds(3).has('match') && kinds(3).has('choice')).toBe(true);
  expect(rubricOf(SESSIONS.find((s) => s.paper.kind === 'map')!)[0]).toBe('Label the map below.');
  expect(rubricOf(SESSIONS.find((s) => s.paper.reuse)!)[1]).toBe('You may use any letter more than once.');
});

it('has a recording for every part, with a start for every line', () => {
  for (const g of segments) {
    expect(existsSync(`public${g.url}`), g.id).toBe(true);
    expect(g.starts, g.id).toHaveLength(g.lines.length);
    expect(g.length).toBeGreaterThan(g.starts.at(-1)!);
  }
  expect(readdirSync('public/sounds/listening').filter((f) => f.endsWith('.mp3'))).toHaveLength(segments.length);
});

it('marks the answer and the trap in the lines', () => {
  for (const g of segments) for (const w of [...g.keys, ...g.trap.words]) expect(g.lines.some((l) => l.text.includes(w)), `${g.id}: ${w}`).toBe(true);
});

it('takes a gap in figures or words, says when a word is too many, and tells a slip of spelling from another word', () => {
  expect(['fifteen', '15', ' Fifteen '].every((x) => isRight(gap('fifteen', '15'), x))).toBe(true);
  expect(isRight(gap('fifteen', '15'), 'twenty')).toBe(false);
  expect(isRight(gap('listener'), 'the listener')).toBe(true);
  expect([isOverLimit(gap('listener'), 'the listener'), isOverLimit(gap('listener'), 'Listener')]).toEqual([true, false]);
  expect(isNearly(gap('story'), 'stories')).toBe(true);
  expect([isNearly(gap('receipt'), 'reciept'), isNearly(gap('repairs'), 'repair'), isNearly(gap('receipt'), 'photo'), isNearly(gap('45', 'forty-five'), '35'), isNearly(gap('soil'), 'soil')]).toEqual([true, true, false, false, false]);
});

it('takes letters for the other questions, two of them in any order', () => {
  const two: Question = { kind: 'two', ask: '', options: ['a', 'b', 'c', 'd', 'e'], right: [1, 3] };
  expect(rightAnswer(two)).toBe('BD');
  expect([isRight(two, 'DB'), isRight(two, 'BC'), isRight(two, 'B')]).toEqual([true, false, false]);
  expect(isRight({ kind: 'pick', item: '', right: 8 }, 'I')).toBe(true);
});

it('finds the line being spoken', () => {
  expect([0, 1.5, 2, 9].map((t) => lineAt({ starts: [0, 2, 4] }, t))).toEqual([0, 0, 1, 2]);
});

it('gives half a lesson a day, brings back what was wrong, and repeats only that at the weekend', () => {
  const thu = openDay('2026-12-31');
  expect(thu).toEqual(SESSIONS[0]!.segments.map((g) => g.id));
  thu.forEach((id, i) => record(id, i > 0, '2026-12-31'));
  expect(listeningDone('2026-12-31', '2026-12-31')).toBe(true);
  const fri = openDay('2027-01-01');
  expect(fri).toEqual([thu[0], ...SESSIONS[1]!.segments.map((g) => g.id)]);
  expect(listeningDone('2027-01-01', '2027-01-01')).toBe(false);
  fri.forEach((id, i) => record(id, i !== 2, '2027-01-01'));
  expect(openDay('2027-01-02')).toEqual([fri[2]]);
  record(fri[2]!, true, '2027-01-02');
  expect(listeningDone('2027-01-02', '2027-01-02')).toBe(true);
  expect(listeningDone('2027-01-03', '2027-01-03')).toBe(true);
  // a later answer does not undo an earlier day
  expect(listeningDone('2026-12-31', '2027-01-03')).toBe(true);
});

it('keeps a slip of today for tomorrow, also at the weekend', () => {
  const id = SESSIONS[5]!.segments[0]!.id;
  record(id, false, '2027-01-02');
  expect(openDay('2027-01-02')).toEqual([]);
  expect(listeningDone('2027-01-02', '2027-01-02')).toBe(true);
  expect(listeningDone('2027-01-03', '2027-01-03')).toBe(false);
  expect(openDay('2027-01-03')).toEqual([id]);
});

it('goes on after a half that was left in the middle, and starts again when all were heard', () => {
  openDay('2026-12-31').slice(0, 2).forEach((id) => record(id, true, '2026-12-31'));
  expect(openDay('2027-01-01')).toHaveLength(3);
  segments.forEach((g) => record(g.id, true, '2027-01-04'));
  expect(openDay('2027-01-05')).toHaveLength(5);
  expect(Object.keys(readStore().tries)).toHaveLength(segments.length);
});

it('names the trap that catches most, once there is enough to say so', () => {
  const by = (kind: string) => segments.filter((g) => g.trap.kind === kind);
  by('change').slice(0, 3).forEach((g, i) => record(g.id, i === 0, '2026-12-31'));
  by('not').slice(0, 6).forEach((g, i) => record(g.id, i > 1, '2026-12-31'));
  by('past').slice(0, 1).forEach((g) => record(g.id, false, '2026-12-31'));
  expect(trapStats(readStore())).toEqual([
    { kind: 'change', wrong: 2, total: 3 },
    { kind: 'not', wrong: 2, total: 6 },
  ]);
});
