import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import gapJson from '../../../content/zh/gap.json';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import general from '../../../content/hsk-words.json';
import { addDays } from '@/lib/roadmap/plan';
import { mergeProgress } from '@/lib/sync/merge';
import type { Json } from '@/types/database';
import { answersOf, boxOf, choose, gapToday, isOpen, moreToday, openDay, partOf, PARTS, partStats, piecesOf, readGap, recordGap, textOf, type GapItem, type GapStore } from './gap';
import { makeLexicon, needOf } from './need';

const items = gapJson.items as GapItem[];
const id = (n: number) => `h4-${String(n).padStart(4, '0')}`;
const upTo = (n: number) => new Set(hsk4.words.slice(0, n).map((w) => w.id));
const placeOf = new Map(hsk4.words.map((w, i) => [w.hz, i + 1]));
const empty: GapStore = { cards: {}, days: {} };
const byId = new Map(items.map((it) => [it.id, it]));

describe('the sentences', () => {
  const lex = makeLexicon(general.words as unknown as [string, string, number | null, number | null][], [...hsk4.words, ...hsk5.words, ...hsk6.words]);

  it('use only HSK 1–3 and words of their own and earlier groups; every gap is a word of their own group', () => {
    const broken: string[] = [];
    for (const it of items) {
      const part = partOf(it.id);
      const between = piecesOf(it).flatMap((p) => (p.t === 'txt' ? [needOf(lex, p.v)] : []));
      const words = [...answersOf(it), ...it.more];
      const need = [...new Set([...between.flatMap((b) => b.need), ...words.map((w) => id(placeOf.get(w) ?? 9999))])].sort();
      if (between.some((b) => b.off.length)) broken.push(`${it.id}: từ ngoài danh sách`);
      if (JSON.stringify(need) !== JSON.stringify(it.need)) broken.push(`${it.id}: need`);
      if (need.some((n) => n > id(part * 100))) broken.push(`${it.id}: từ của mảng sau`);
      if (answersOf(it).some((w) => Math.ceil(placeOf.get(w)! / 100) !== part)) broken.push(`${it.id}: ô trống khác mảng`);
      if (new Set(words).size !== words.length || it.more.length < 2 || answersOf(it).length < 2) broken.push(`${it.id}: khung từ`);
    }
    expect(broken).toEqual([]);
  });

  it('practise every one of the 600 words at least twice, with about 100 sentences for each group', () => {
    const seen = new Map<string, number>();
    for (const it of items) for (const w of answersOf(it)) seen.set(w, (seen.get(w) ?? 0) + 1);
    expect(hsk4.words.filter((w) => (seen.get(w.hz) ?? 0) < 2).map((w) => w.hz)).toEqual([]);
    for (const p of PARTS) expect(items.filter((it) => partOf(it.id) === p).length, `mảng ${p}`).toBeGreaterThanOrEqual(100);
    expect(new Set(items.map((it) => it.id)).size).toBe(items.length);
    expect(new Set(items.map(textOf)).size).toBe(items.length);
  });

  it('have a translation and a pinyin syllable for every character', () => {
    for (const it of items) {
      expect(it.vi, it.id).toMatch(/[.?!]$/);
      expect(it.zh, it.id).toMatch(/[。？！]$/);
      const units = [...textOf(it)].filter((c) => /\p{Script=Han}/u.test(c)).length;
      const syllables = it.py.replace(/[,.?!:;"]/g, ' ').split(/\s+/).filter(Boolean);
      // 点儿 = diǎnr: 儿 has no syllable of its own
      const joined = syllables.filter((s) => s.endsWith('r') && !/^[eéěè]r$/.test(s)).length;
      expect(syllables.length + joined, `${it.id} ${it.py}`).toBe(units);
    }
  });

  it('are what content/zh/gap.txt says (run scripts/build-zh-gap.ts after changing it)', () => {
    const lines = readFileSync('content/zh/gap.txt', 'utf8').split('\n').filter((l) => l.includes(' | '));
    const source = lines.filter((l) => !l.startsWith('//')).map((l) => l.split(' | ').map((x) => x.trim()));
    expect(items.map((it) => [it.zh, it.vi, it.more.join(' ')])).toEqual(source);
  });
});

describe('the box', () => {
  it('holds the answers and the other words, mixed the same way all day', () => {
    const it = items[0]!;
    expect(boxOf(it, '2026-12-25')).toEqual(boxOf(it, '2026-12-25'));
    expect([...boxOf(it, '2026-12-25')].sort()).toEqual([...answersOf(it), ...it.more].sort());
    // the answers are not always first
    expect(items.filter((x) => boxOf(x, '2026-12-25')[0] === answersOf(x)[0]).length).toBeLessThan(items.length / 2);
  });
});

describe('the sentences of a day', () => {
  beforeEach(() => localStorage.clear());
  const answer = (ids: string[], date: string, right: (id: string) => boolean) => ids.forEach((x) => recordGap(x, answersOf(byId.get(x)!).map(() => right(x)), date));

  it('open with the words learnt, the newest words first, and never use a word that is not learnt', () => {
    expect(choose(items, new Set(), empty, '2026-12-25')).toEqual([]);
    for (const n of [100, 120, 140, 333, 600]) {
      const learnt = upTo(n);
      const ids = choose(items, learnt, empty, '2026-12-25');
      expect(ids).toHaveLength(3);
      for (const x of ids) {
        expect(isOpen(byId.get(x)!, learnt), x).toBe(true);
        expect(partOf(x)).toBe(Math.ceil(n / 100));
      }
      const words = ids.flatMap((x) => answersOf(byId.get(x)!));
      expect(new Set(words).size).toBe(words.length);
    }
    // 20 more words open more sentences
    expect(items.filter((it) => isOpen(it, upTo(120))).length).toBeGreaterThan(items.filter((it) => isOpen(it, upTo(100))).length + 10);
  });

  it('are fixed for the day; a wrong one comes back the next day, a right one after 2, 4, 7 … days', () => {
    const learnt = upTo(140);
    const d1 = openDay(items, learnt, '2026-12-25');
    expect(d1.fresh).toEqual(d1.ids);
    expect(openDay(items, upTo(160), '2026-12-25').ids).toEqual(d1.ids);
    answer(d1.ids, '2026-12-25', (x) => x !== d1.ids[1]);
    expect(gapToday('2026-12-25')).toEqual({ done: 3, total: 3, finished: true });
    expect(gapToday('2026-12-26')).toEqual({ done: 0, total: 3, finished: false });

    const d2 = openDay(items, learnt, '2026-12-26');
    expect(d2.ids[0]).toBe(d1.ids[1]);
    expect(d2.fresh).toEqual(d2.ids.slice(1));
    answer(d2.ids, '2026-12-26', () => true);

    // two of the 25th are due again on the 27th: one of them, and two new sentences
    const d3 = openDay(items, learnt, '2026-12-27');
    expect(d3.ids.filter((x) => d1.ids.includes(x))).toHaveLength(1);
    expect(d3.fresh).toHaveLength(2);
  });

  it('are all repeated when all of them were wrong', () => {
    const learnt = upTo(100);
    const d1 = openDay(items, learnt, '2026-12-25');
    answer(d1.ids, '2026-12-25', () => false);
    const d2 = openDay(items, learnt, '2026-12-26');
    expect([...d2.ids].sort()).toEqual([...d1.ids].sort());
    expect(d2.fresh).toEqual([]);
  });

  it('count the first check only, once a day', () => {
    const learnt = upTo(100);
    const [x] = openDay(items, learnt, '2026-12-25').ids as [string];
    recordGap(x, [true, false], '2026-12-25');
    recordGap(x, [true, true], '2026-12-25');
    expect(readGap().cards[x]).toMatchObject({ box: 0, due: '2026-12-26', seen: 1, wrong: 1 });
    expect(readGap().days['2026-12-25']!.first[x]).toEqual([true, false]);
  });

  it('can be followed by 3 more, which do not change whether the day is done', () => {
    const learnt = upTo(100);
    const d = openDay(items, learnt, '2026-12-25');
    answer(d.ids, '2026-12-25', () => true);
    const more = moreToday(items, learnt, '2026-12-25');
    expect(new Set(more.ids).size).toBe(6);
    expect(more.ids.slice(0, 3)).toEqual(d.ids);
    expect(gapToday('2026-12-25').finished).toBe(true);
  });

  it('keep coming for months: every day has 3 sentences of learnt words, wrong ones always return the next day', () => {
    let date = '2026-12-25';
    let known = 100;
    let fresh = 0;
    for (let i = 0; i < 240; i++) {
      const learnt = upTo(known);
      const wrongYesterday = Object.entries(readGap().cards).filter(([, c]) => c.box === 0 && c.last === addDays(date, -1)).map(([x]) => x);
      const day = openDay(items, learnt, date);
      expect(day.ids).toHaveLength(3);
      expect(day.ids.every((x) => isOpen(byId.get(x)!, learnt))).toBe(true);
      for (const x of wrongYesterday) expect(day.ids, date).toContain(x);
      fresh += day.fresh.length;
      answer(day.ids, date, (x) => (x.charCodeAt(4) + i) % 5 !== 0);
      known = Math.min(600, known + 20);
      date = addDays(date, 1);
    }
    expect(fresh).toBeGreaterThan(300);
    const stats = partStats(items, upTo(600), readGap(), date);
    expect(stats.reduce((n, s) => n + s.seen, 0)).toBe(fresh);
    expect(stats.every((s) => s.open === s.total && s.seen === s.right + s.wrong)).toBe(true);
  });

  it('two devices: a day only opened here does not hide the answers given on the other one', () => {
    const learnt = upTo(100);
    openDay(items, learnt, '2026-12-25');
    const here = readGap();
    localStorage.clear();
    answer(openDay(items, learnt, '2026-12-25').ids, '2026-12-25', () => true);
    const there = readGap();
    for (const joined of [mergeProgress(here as unknown as Json, there as unknown as Json), mergeProgress(there as unknown as Json, here as unknown as Json)] as unknown as GapStore[])
      expect(gapToday('2026-12-25', joined).finished).toBe(true);
  });

  it('two devices: the later answer of a sentence and the later state of a day are kept', () => {
    const card = (box: number, at: string) => ({ box, due: '2026-12-27', last: '2026-12-25', seen: 1, wrong: 0, at });
    const a = { cards: { x: card(0, '2026-12-25T01:00:00Z'), y: card(1, '2026-12-25T01:00:00Z') }, days: {} };
    const b = { cards: { x: card(1, '2026-12-25T02:00:00Z') }, days: { '2026-12-25': { ids: ['x'], fresh: [], first: {}, at: '2026-12-25T02:00:00Z' } } };
    for (const joined of [mergeProgress(a as Json, b as Json), mergeProgress(b as Json, a as Json)] as unknown as GapStore[]) {
      expect(joined.cards.x!.box).toBe(1);
      expect(joined.cards.y!.box).toBe(1);
      expect(joined.days['2026-12-25']!.ids).toEqual(['x']);
    }
  });
});
