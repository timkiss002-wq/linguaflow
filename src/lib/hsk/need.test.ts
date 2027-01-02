import { describe, expect, it } from 'vitest';
import base from '../../../content/zh/base.json';
import grammar from '../../../content/zh/grammar.json';
import syllabus from '../../../content/zh/syllabus.json';
import general from '../../../content/hsk-words.json';
import { makeLexicon, needOf, type WordLists } from './need';
import { book } from './testing';

const lex = makeLexicon({ general: general.words as unknown as WordLists['general'], syllabus: syllabus as unknown as WordLists['syllabus'], base, road: book.all });
const id = (hz: string) => book.idOf.get(hz)!;

describe('examples use only words already learnt', () => {
  it('sees the words of the road that must be learnt first, and those outside it', () => {
    expect(needOf(lex, '她的体温很正常。').need).toEqual([id('体温'), id('正常')].sort());
    // 保养 is a word of its own in the exam list, above HSK6: not 保 + 养
    expect(needOf(lex, '他很会保养身体。').off).toEqual(['保养']);
    expect(needOf(lex, '你把手机关了。')).toEqual({ need: [], off: [] });
    expect(needOf(lex, '他是模特儿。')).toEqual({ need: [id('模特儿')], off: [] });
  });

  it('every example of the road: known words, words before it on the road and the word itself', () => {
    const broken: string[] = [];
    for (const w of book.all) {
      for (const e of w.ex) {
        const r = needOf(lex, e.zh);
        if (r.off.length || r.need.some((n) => n > w.id)) broken.push(`${w.hz}: ${e.zh} ${r.off.join(' ')}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('every grammar sentence and example: known words and the road, tagged with the words it needs', () => {
    for (const p of grammar.points) {
      for (const s of [...p.examples, ...p.sentences] as { zh: string; need?: string[] }[]) {
        const r = needOf(lex, s.zh);
        expect(r.off, s.zh).toEqual([]);
        expect(s.need ?? [], `${s.zh} — run scripts/build-zh-arrange.ts`).toEqual(r.need);
      }
    }
  });
});
