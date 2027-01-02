import { existsSync } from 'node:fs';
import katex from 'katex';
import { describe, expect, it } from 'vitest';
import chinese from '../../../content/csca/chinese.json';
import math from '../../../content/csca/math.json';
import { SYNCED_KEYS } from '@/lib/sync/merge';
import { questionById, reviewQuestions, SUBJECTS, testQuestions, typedRight, wordById, WORDS } from './content';
import { CSCA_KEY, dueCsca, openFixes, parseCsca, withAnswers, withCards, withPart } from './progress';

const [zh, toan] = SUBJECTS as [(typeof SUBJECTS)[0], (typeof SUBJECTS)[0]];
const all = SUBJECTS.flatMap((s) => [...s.stages.flatMap((t) => t.parts.flatMap((p) => p.questions ?? [])), ...testQuestions(s)]);

describe('CSCA content', () => {
  it('has the whole of both booklets', () => {
    expect(zh.stages).toHaveLength(14);
    expect(toan.stages).toHaveLength(14);
    expect(WORDS.filter((w) => w.subject === 'zh')).toHaveLength(280);
    expect(WORDS.filter((w) => w.subject === 'toan')).toHaveLength(140);
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(420);
    expect(testQuestions(zh)).toHaveLength(40);
    expect(testQuestions(toan)).toHaveLength(48);
    expect(toan.stages.flatMap((t) => t.parts.at(-1)!.questions!)).toHaveLength(112);
    for (const s of SUBJECTS) expect(existsSync(`public${s.pdf}`)).toBe(true);
  });
  it('every question has four different options, one answer and an explanation, and its own id', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    for (const q of all) {
      expect(new Set(q.op).size, q.id).toBe(4);
      expect(q.op[q.a], q.id).toBeTruthy();
      expect(q.ex, q.id).toBeTruthy();
      expect(questionById(q.id)).toBe(q);
      // a question without words of its own is a gap of its cloze passage
      if (!q.st) expect(q.passage!.zh.join(''), q.id).toContain(`{${q.n}}`);
    }
  });
  it('every sheet uses each of its ten words once, in a sentence with one gap', () => {
    for (const s of SUBJECTS)
      for (const p of s.stages.flatMap((t) => t.parts))
        if (p.rows) expect(p.rows.map((r) => r.word.id).sort()).toEqual(p.words!.map((w) => w.id).sort());
    for (const g of chinese.stages.flatMap((t) => t.groups.flatMap((x) => x.gaps))) expect(g.zh.match(/\[.+?\]/g), g.zh).toEqual([`[${g.w}]`]);
  });
  it('every formula can be drawn', () => {
    const tex = [...JSON.stringify([math, chinese]).matchAll(/\$([^$]+)\$/g)].map((m) => JSON.parse(`"${m[1]}"`) as string);
    expect(tex.length).toBeGreaterThan(1000);
    for (const t of tex) expect(() => katex.renderToString(t, { strict: false }), t).not.toThrow();
  });
  it('asks each due word in three steps with one right option', () => {
    for (const w of WORDS) {
      const qs = reviewQuestions([w], 5);
      expect(qs.map((q) => q.kind), w.id).toEqual(w.hz === '前n项和' ? ['meaning', 'type'] : ['meaning', 'gap', 'type']);
      for (const q of qs) if (q.kind !== 'type') expect(q.options.filter((o) => o === q.answer), w.id).toHaveLength(1);
      for (const q of qs) if (q.kind !== 'type') expect(new Set(q.options).size, w.id).toBe(4);
      expect(typedRight(w, ` ${w.hz} `)).toBe(true);
    }
    expect(typedRight(wordById('zh:选项')!, '下列')).toBe(false);
  });
});

describe('CSCA progress', () => {
  const at = '2027-01-02T10:00:00.000Z';
  it('is a store of its own that follows the account', () => {
    expect(SYNCED_KEYS).toContain(CSCA_KEY);
    expect(parseCsca('not json')).toEqual({ cards: {}, parts: {}, fixes: {} });
  });
  it('keeps the best result, opens a missed question and closes it when right', () => {
    let p = withPart(parseCsca(null), 'zh:1:q', { score: 6, total: 7, at });
    p = withPart(p, 'zh:1:q', { score: 2, total: 7, at });
    expect(p.parts['zh:1:q']!.score).toBe(6);
    p = withAnswers(p, { 'x1-21': false, 'x1-22': true }, at);
    expect(openFixes(p)).toEqual(['x1-21']);
    expect(openFixes(withAnswers(p, { 'x1-21': true }, at))).toEqual([]);
  });
  it('brings back words when they are due', () => {
    const card = { word_id: 'zh:选项', status: 'learning' as const, interval_days: 1, ease_factor: 2.5, repetitions: 1, lapses: 0, due_at: '2027-01-03T10:00:00.000Z', learned_on: '2027-01-02', source: 'learn' as const, last_reviewed_at: at };
    const p = withCards(parseCsca(null), [card], at);
    expect(dueCsca(p, Date.parse(at))).toHaveLength(0);
    expect(dueCsca(p, Date.parse('2027-01-04T00:00:00Z'))).toHaveLength(1);
  });
});
