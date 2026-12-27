import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import choiceJson from '../../../content/zh/choice.json';
import gapJson from '../../../content/zh/gap.json';
import general from '../../../content/hsk-words.json';
import hsk4 from '../../../content/zh/hsk4.json';
import hsk5 from '../../../content/zh/hsk5.json';
import hsk6 from '../../../content/zh/hsk6.json';
import { choicesFromGap, loadChoices, optionsOf, type Choice } from './choice';
import type { GapItem } from './gap';
import { makeLexicon, needOf } from './need';

const passages = Object.entries(choiceJson.items as Record<string, Choice>);
const placeOfId = new Map(hsk4.words.map((w, i) => [w.id, i + 1]));
const groupEnd = (place: number) => (place <= 100 ? 100 : Math.ceil(place / 20) * 20);

describe('the passages', () => {
  const lex = makeLexicon(general.words as unknown as [string, string, number | null, number | null][], [...hsk4.words, ...hsk5.words, ...hsk6.words]);

  it('and their choices use only words learnt by the time the word is learnt', () => {
    const broken: string[] = [];
    passages.forEach(([hz, c], i) => {
      expect(hz).toBe(hsk4.words[i]!.hz);
      for (const text of [...c.zh.split(`[${hz}]`), ...c.more]) {
        const { need, off } = needOf(lex, text);
        if (off.length || need.some((id) => (placeOfId.get(id) ?? 9999) > groupEnd(i + 1))) broken.push(`${hz}: ${[...off, ...need].join(' ')}`);
      }
      if (c.zh.split(`[${hz}]`).length !== 2 || new Set([hz, ...c.more]).size !== 4 || !c.why) broken.push(hz);
    });
    expect(broken).toEqual([]);
  });

  it('are what content/zh/choice.txt says (run scripts/build-zh-choice.ts after changing it)', () => {
    const lines = readFileSync('content/zh/choice.txt', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('//'));
    expect(passages.map(([, c]) => [c.zh, c.vi, c.more.join(' '), c.why].join(' | '))).toEqual(lines);
  });
});

describe('the bank', () => {
  it('has a question with four choices for each of the 600 words, the passage first', async () => {
    const bank = await loadChoices();
    for (const w of hsk4.words) {
      const c = bank.get(w.hz);
      expect(c?.zh, w.hz).toContain(`[${w.hz}]`);
      expect(new Set(optionsOf(w.hz, c!)).size, w.hz).toBe(4);
    }
    expect(bank.get('打扰')!.why).toBeTruthy();
  });

  it('leaves one gap of a "Đục lỗ" sentence open', () => {
    for (const [w, c] of choicesFromGap(gapJson.items as GapItem[])) expect(c.zh.match(/\[[^\]]+\]/g)).toEqual([`[${w}]`]);
  });
});
