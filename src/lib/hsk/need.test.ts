import { describe, expect, it } from 'vitest';
import grammar from '../../../content/zh/grammar.json';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import general from '../../../content/hsk-words.json';
import { groupStart, makeLexicon, needOf } from './need';

const sheet = [...hsk4.words, ...hsk5.words, ...hsk6.words];
const lex = makeLexicon(general.words as unknown as [string, string, number | null, number | null][], sheet);
const id = (n: number) => `h4-${String(n).padStart(4, '0')}`;

describe('examples use only words already learnt', () => {
  it('groups the sheet as the learner studies it', () => {
    expect([1, 100, 101, 120, 121, 140, 141].map(groupStart)).toEqual([100, 100, 100, 100, 120, 120, 140]);
  });

  it('sees 对面 as a word that must be learnt first', () => {
    expect(needOf(lex, '银行就在学校对面。').need).toContain(id(101));
  });

  it('every HSK4 example: HSK 1–3, the word itself and words learnt before its group of 20', () => {
    const broken: string[] = [];
    for (const w of hsk4.words) {
      const last = id(groupStart(Number(w.id.slice(3))));
      for (const e of w.ex) {
        const r = needOf(lex, e.zh);
        if (r.off.length || r.need.some((n) => n > last && n !== w.id)) broken.push(`${w.hz}: ${e.zh}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('every grammar sentence is tagged with the words it needs and its pieces spell it out', () => {
    for (const p of grammar.points) {
      for (const s of p.sentences as { zh: string; parts: string[]; need?: string[]; off?: boolean }[]) {
        const r = needOf(lex, s.zh);
        expect(r.off, s.zh).toEqual([]);
        expect(s.need ?? [], `${s.zh} — run scripts/zh-need.ts`).toEqual(r.need);
        expect(s.zh.startsWith(s.parts.join('')), s.zh).toBe(true);
        expect(s.parts.length).toBeGreaterThan(1);
      }
    }
  });
});
