import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import base from '../../../content/zh/base.json';
import choiceJson from '../../../content/zh/choice.json';
import syllabus from '../../../content/zh/syllabus.json';
import general from '../../../content/hsk-words.json';
import { loadChoices, optionsOf, type Choice } from './choice';
import { makeLexicon, needOf, type WordLists } from './need';
import { book } from './testing';

const questions = Object.entries(choiceJson.items as Record<string, Choice>);

describe('the reading questions', () => {
  const lex = makeLexicon({ general: general.words as unknown as WordLists['general'], syllabus: syllabus as unknown as WordLists['syllabus'], base, road: book.all });

  it('use only words learnt by the time the word is learnt, in the passage, the question and the answers', () => {
    const broken: string[] = [];
    for (const [hz, c] of questions) {
      // a word that is not on the road was learnt with the old list: its question may use the HSK3–4 words
      const last = book.idOf.get(hz) ?? 'h4-9999';
      for (const text of [...c.zh.split(`[${hz}]`), c.ask, c.right, ...c.wrong]) {
        const { need, off } = needOf(lex, text);
        if (off.length || need.some((id) => id > last)) broken.push(`${hz}: ${[...off, ...need].join(' ')}`);
      }
      if (c.zh.split(`[${hz}]`).length !== 2 || c.wrong.length !== 2 || new Set([c.right, ...c.wrong]).size !== 3 || !c.why) broken.push(hz);
    }
    expect(broken).toEqual([]);
  });

  it('are what content/zh/choice*.txt say (run scripts/build-zh-choice.ts after changing them)', () => {
    const lines = ['choice.txt', 'choice5.txt', 'choice-old.txt'].flatMap((f) => readFileSync(`content/zh/${f}`, 'utf8').split('\n')).filter((l) => l.trim() && !l.startsWith('//'));
    expect(questions.map(([, c]) => [c.zh, c.vi, c.ask, c.right, ...c.wrong, c.why].join(' | '))).toEqual(lines);
  });

  it('there is one for each word of the road up to HSK5, with three answers', async () => {
    const bank = await loadChoices();
    for (const w of book.all) if (w.id < 'h6') expect(new Set(optionsOf(bank.get(w.hz)!)).size, w.hz).toBe(3);
  });
});
