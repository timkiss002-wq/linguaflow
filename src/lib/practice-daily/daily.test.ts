import { describe, expect, it } from 'vitest';
import { TFNG_PASSAGES, WORD_FORM_MCQ, tfngSet, wordFormSet } from './index';

describe('daily content', () => {
  it('TFNG statements have an answer and an explanation, with evidence for TRUE and FALSE', () => {
    expect(TFNG_PASSAGES.length).toBeGreaterThanOrEqual(30);
    for (const p of TFNG_PASSAGES)
      for (const s of p.q) {
        expect(['T', 'F', 'NG']).toContain(s.a);
        expect(s.w.length).toBeGreaterThan(5);
        if (s.a !== 'NG') {
          expect(s.ev, s.s).toBeTruthy();
          expect(p.text.includes(s.ev!), `${p.id}: ${s.ev}`).toBe(true);
        }
      }
  });
  it('word-form questions keep the answer among the options', () => {
    expect(WORD_FORM_MCQ.length).toBeGreaterThan(150);
    for (const m of WORD_FORM_MCQ) {
      expect(m.q).toContain('___');
      expect(m.o[m.a]).toBeTruthy();
      expect(new Set(m.o.map((o) => o.toLowerCase())).size).toBe(m.o.length);
    }
  });
});

describe('daily selection', () => {
  it('word form and TFNG amounts follow the phase', () => {
    expect(wordFormSet('2026-11-19', 1, 0)).toHaveLength(5);
    expect(wordFormSet('2027-03-20', 3, 120)).toHaveLength(10);
    expect(tfngSet(1, 0)).toHaveLength(1);
    expect(new Set(tfngSet(3, 7).map((p) => p.id)).size).toBe(3);
  });
});
