import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import choiceJson from '../../../content/zh/choice.json';
import general from '../../../content/hsk-words.json';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import { loadChoices, optionsOf, type Choice } from './choice';
import { makeLexicon, needOf } from './need';

const questions = Object.entries(choiceJson.items as Record<string, Choice>);
const order = [...hsk4.words, ...hsk5.words];
const placeOfId = new Map(order.map((w, i) => [w.id, i + 1]));
/** HSK4: the first 100 words, then 20 at a time; HSK5 (after the 600): 10 at a time */
const groupEnd = (place: number) => (place <= 100 ? 100 : place <= 600 ? Math.ceil(place / 20) * 20 : Math.ceil(place / 10) * 10);

describe('the reading questions', () => {
  const lex = makeLexicon(general.words as unknown as [string, string, number | null, number | null][], [...hsk4.words, ...hsk5.words, ...hsk6.words]);

  it('use only words learnt by the time the word is learnt, in the passage, the question and the answers', () => {
    const broken: string[] = [];
    questions.forEach(([hz, c], i) => {
      expect(hz).toBe(order[i]!.hz);
      for (const text of [...c.zh.split(`[${hz}]`), c.ask, c.right, ...c.wrong]) {
        const { need, off } = needOf(lex, text);
        if (off.length || need.some((id) => (placeOfId.get(id) ?? 9999) > groupEnd(i + 1))) broken.push(`${hz}: ${[...off, ...need].join(' ')}`);
      }
      if (c.zh.split(`[${hz}]`).length !== 2 || c.wrong.length !== 2 || new Set([c.right, ...c.wrong]).size !== 3 || !c.why) broken.push(hz);
    });
    expect(broken).toEqual([]);
  });

  it('are what content/zh/choice.txt says (run scripts/build-zh-choice.ts after changing it)', () => {
    const lines = ['choice.txt', 'choice5.txt'].flatMap((f) => readFileSync(`content/zh/${f}`, 'utf8').split('\n')).filter((l) => l.trim() && !l.startsWith('//'));
    expect(questions.map(([, c]) => [c.zh, c.vi, c.ask, c.right, ...c.wrong, c.why].join(' | '))).toEqual(lines);
  });

  it('there is one for each HSK4 word and the first 300 of HSK5, with three answers', async () => {
    const bank = await loadChoices();
    for (const w of order.slice(0, 900)) expect(new Set(optionsOf(bank.get(w.hz)!)).size, w.hz).toBe(3);
  });
});
