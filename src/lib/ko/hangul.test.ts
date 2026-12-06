import { describe, expect, it } from 'vitest';
import { block, compose, decompose, ITEMS, LESSONS, lessonItems, practiceBlock } from './hangul';
import { buildKoCard, normalizeKo } from './session';

describe('Hangul content', () => {
  it('has 8 lessons covering 40 letters, 7 final sounds and 10 words, unique ids', () => {
    expect(LESSONS).toHaveLength(8);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(ITEMS.filter((i) => i.kind === 'vowel')).toHaveLength(21);
    expect(ITEMS.filter((i) => i.kind === 'consonant')).toHaveLength(19);
    expect(lessonItems(7)).toHaveLength(7);
    expect(lessonItems(8)).toHaveLength(10);
    for (const i of ITEMS) expect(i.id).toMatch(/^ko-[a-z]+$/);
  });
});

describe('blocks', () => {
  it('composes and splits syllables', () => {
    expect(block('ㅎ', 'ㅏ', 'ㄴ')).toBe('한');
    expect(block('ㄱ', 'ㅜ', 'ㄱ')).toBe('국');
    expect(compose(['ㅎ', 'ㅏ', 'ㄴ', 'ㄱ', 'ㅜ', 'ㄱ'])).toBe('한국');
    expect(compose(['ㅇ', 'ㅏ', 'ㄴ', 'ㄴ', 'ㅕ', 'ㅇ'])).toBe('안녕');
    expect(compose(['ㄱ', 'ㅏ', 'ㄴ', 'ㅏ'])).toBe('가나');
    expect(compose(['ㅏ'])).toBe('ㅏ');
    expect(decompose('한국')).toEqual(['ㅎ', 'ㅏ', 'ㄴ', 'ㄱ', 'ㅜ', 'ㄱ']);
    expect(normalizeKo(' 안녕하세요! ')).toBe('안녕하세요');
  });

  it('builds practice syllables from learnt letters', () => {
    const vowels = lessonItems(1);
    const g = ITEMS.find((i) => i.text === 'ㄱ')!;
    const p = practiceBlock(g, vowels, 3)!;
    expect(p.parts[0]).toBe('ㄱ');
    expect(block(p.parts[0]!, p.parts[1]!)).toBe(p.text);
    // first lesson: vowels go after the silent ㅇ
    expect(practiceBlock(vowels[0]!, vowels, 1)!.text).toBe('아');
    const fk = ITEMS.find((i) => i.id === 'ko-fk')!;
    expect(decompose(practiceBlock(fk, ITEMS, 2)!.text)[2]).toBe('ㄱ');
  });

  it('makes 4-choice questions with the right answer among them', () => {
    for (const item of ITEMS) {
      const c = buildKoCard(item, ITEMS, 5);
      expect(c.hear.options).toHaveLength(4);
      expect(c.hear.options[c.hear.answer]).toBe(item.text);
      expect(new Set(c.read.options).size).toBe(4);
    }
  });
});
