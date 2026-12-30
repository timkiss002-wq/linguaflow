import { existsSync, readdirSync } from 'node:fs';
import { afterEach, expect, it } from 'vitest';
import { LESSONS, SESSIONS, answerText, isRight, lineAt, listeningDone, openDay, readStore, record } from '.';

afterEach(() => localStorage.clear());
const segments = SESSIONS.flatMap((s) => s.segments);

it('has all four parts, five questions a half, and a recording with a start for every line', () => {
  expect([...new Set(LESSONS.map((l) => l.part))].sort()).toEqual([1, 2, 3, 4]);
  for (const s of SESSIONS) expect(s.segments, s.id).toHaveLength(5);
  for (const g of segments) {
    expect(existsSync(`public${g.url}`), g.id).toBe(true);
    expect(g.starts, g.id).toHaveLength(g.lines.length);
    expect(g.length).toBeGreaterThan(g.starts.at(-1)!);
  }
  expect(readdirSync('public/sounds/listening').filter((f) => f.endsWith('.mp3'))).toHaveLength(segments.length);
});

it('takes the answer in figures or words, and with an article', () => {
  const gap = segments.find((g) => g.q.kind === 'gap' && g.q.accept.includes('15'))!.q;
  expect(['fifteen', '15', ' Fifteen '].every((x) => isRight(gap, x))).toBe(true);
  expect(isRight(gap, 'twenty')).toBe(false);
  expect(isRight({ kind: 'gap', before: '', after: '', accept: ['listener'] }, 'the listener')).toBe(true);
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

it('goes on after a half that was left in the middle, and starts again when all were heard', () => {
  openDay('2026-12-31').slice(0, 2).forEach((id) => record(id, true, '2026-12-31'));
  expect(openDay('2027-01-01')).toHaveLength(3);
  segments.forEach((g) => record(g.id, true, '2027-01-04'));
  expect(openDay('2027-01-05')).toHaveLength(5);
  expect(Object.keys(readStore().tries)).toHaveLength(segments.length);
});

it('shows the answer in the words that are marked', () => {
  for (const g of segments) {
    expect(g.lines.some((l) => l.text.includes(g.key)), g.id).toBe(true);
    expect(answerText(g.q)).toBeTruthy();
  }
});
