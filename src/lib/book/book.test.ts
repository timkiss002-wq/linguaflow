// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { structureById } from '@/lib/grammar/structures';
import { TESTS } from '@/lib/ielts/tests';
import { EXERCISES, SKILLS, UNITS, answerCount, checkSentence, countLabel, exerciseById, fieldOf, hrefOf, marksOf, readSaved, sameAnswer, spotText, writeSaved, type Answers, type Block, type Exercise, type Part } from '.';

afterEach(() => localStorage.clear());

const parts = EXERCISES.flatMap((e) => (e.parts ?? []).map((part) => [e, part] as const));
/** The answers of the key; `which` = 0 for the first accepted one. */
function key(part: Part, which = 0): Answers {
  if (part.kind === 'open') return {};
  if (part.kind === 'spot')
    return Object.fromEntries(
      part.items.flatMap((x) => {
        const { tokens, marks } = spotText(x.text);
        return marks.map((m, k) => [fieldOf(0, x.n, tokens.find((t) => t.mark === k)!.i), m.right[which % m.right.length]!]);
      }),
    );
  if (part.kind === 'choice') return Object.fromEntries(part.items.map((x) => [fieldOf(0, x.n), String(x.a)]));
  if (part.kind === 'match') return Object.fromEntries(part.items.map((x) => [fieldOf(0, x.n), x.a]));
  return Object.fromEntries(part.items.map((x) => [fieldOf(0, x.n), x.a[which % x.a.length]!]));
}
const blocksOf = (e: Exercise): Block[] => {
  const deep = (b: Block): Block[] => [b, ...('b' in b ? b.b.flatMap(deep) : [])];
  return [...(e.intro ?? []), ...(e.after ?? []), ...(e.parts ?? []).flatMap((x) => [...(x.figure ? [x.figure] : []), ...(x.kind === 'open' ? (x.model ?? []) : [])])].flatMap(deep);
};

describe('exercises of the coursebook', () => {
  it('has the 80 exercises of the PDF under their numbers, 11 of them sent by the learner', () => {
    expect(UNITS).toHaveLength(10);
    expect(EXERCISES).toHaveLength(80);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(80);
    expect(EXERCISES.filter((e) => e.own).map((e) => e.id)).toEqual(['1.5', '1.6', '1.7', '2.4', '3.5', '4.7', '5.4', '5.6', '7.5', '8.5', '8.7']);
    for (const e of EXERCISES) {
      expect(SKILLS.some((s) => s.id === e.skill), e.id).toBe(true);
      expect(Boolean(e.reading) !== Boolean(e.parts?.length), e.id).toBe(true);
      for (const s of e.structures ?? []) expect(structureById(s), `${e.id}: ${s}`).toBeDefined();
    }
  });

  it('marks every accepted answer right and an empty sheet wrong', () => {
    for (const [e, part] of parts) {
      for (const which of [0, 1, 2, 3, 4, 5])
        for (const m of marksOf(part, 0, key(part, which))) expect(m.ok, `${e.id} ${m.key}`).toBe(true);
      expect(marksOf(part, 0, {}).some((m) => m.ok), e.id).toBe(false);
    }
  });

  it('never accepts the mistake itself', () => {
    for (const [e, part] of parts) {
      if (part.kind === 'spot') for (const x of part.items) for (const m of spotText(x.text).marks) expect(sameAnswer(m.wrong, m.right), `${e.id}: ${m.wrong}`).toBe(false);
      if (part.kind === 'write' && part.fix) for (const x of part.items) expect(checkSentence(x, x.q).verdict, `${e.id}: ${x.q}`).toBe('wrong');
    }
  });

  it('gives a reason for every answer, and a model for every text to write', () => {
    for (const e of EXERCISES.filter((x) => x.parts)) {
      for (const part of e.parts!) {
        if (part.kind === 'open') continue;
        for (const x of part.items) {
          if (part.kind === 'spot') expect(x.w, `${e.id} ${x.n}`).toHaveLength(spotText((x as { text: string }).text).marks.length);
          else expect(Boolean(x.w) || Boolean(e.after?.length), `${e.id} ${x.n}`).toBe(true);
        }
        // a verb of the box can need an ending, so its beginning is enough
        if ('bank' in part && part.bank) for (const x of part.items as { n: string; a: string[] }[]) expect(part.bank.some((b) => x.a[0]!.toLowerCase().startsWith(b.toLowerCase().slice(0, 5))), `${e.id} ${x.n}: ${x.a[0]}`).toBe(true);
      }
      const open = e.parts!.filter((x) => x.kind === 'open');
      if (open.length) expect(open.some((x) => x.model?.length), e.id).toBe(true);
    }
  });

  it('opens reading passages that exist, and has every picture with a description', () => {
    for (const e of EXERCISES.filter((x) => x.reading)) {
      const test = TESTS.find((t) => t.id === e.reading!.test);
      expect(test?.parts.some((p) => p.id === e.reading!.part), e.id).toBe(true);
      expect(hrefOf(e)).toBe(`/ielts/${e.reading!.test}?parts=${e.reading!.part}&mode=practice`);
    }
    const figures = EXERCISES.flatMap(blocksOf).flatMap((b) => (b.t === 'fig' ? [b] : []));
    expect(figures.length).toBeGreaterThan(3);
    for (const f of figures) {
      expect(existsSync(`public/book/${f.src}`), f.src).toBe(true);
      expect(f.alt.length, f.src).toBeGreaterThan(20);
    }
  });

  it('says what there is to do: questions, gaps or mistakes', () => {
    const label = (id: string) => countLabel(exerciseById(id)!);
    expect([label('1.5'), label('1.1'), label('1.9'), label('1.7')]).toEqual(['10 câu', '15 chỗ trống', '10 lỗi', '15 câu']);
    expect(answerCount(exerciseById('8.8')!)).toBe(0);
  });
});

describe('marking', () => {
  it('ignores capitals, accents, hyphens and short forms', () => {
    expect(sameAnswer('  Cafe ', ['café'])).toBe(true);
    expect(sameAnswer('well known', ['well-known'])).toBe(true);
    expect(sameAnswer("doesn't", ['does not'])).toBe(true);
    expect(sameAnswer('', ['the'])).toBe(false);
    expect(sameAnswer('visitor', ['visitors'])).toBe(false);
  });

  it('takes a sentence with or without the words printed in front of the box', () => {
    const item = { n: '1', q: 'We could not hear because of the music.', start: 'The music was', a: ['The music was too loud for us to hear.'] };
    expect(checkSentence(item, 'too loud for us to hear').verdict).toBe('correct');
    expect(checkSentence(item, 'The music was too loud for us to hear.').verdict).toBe('correct');
    expect(checkSentence(item, 'so loud for us to hear').verdict).toBe('wrong');
  });

  it('cuts a text into words and finds a mistake of two words from either of them', () => {
    const text = 'She gave us [an advice>some advice/advice], and we left.';
    const { tokens, marks } = spotText(text);
    expect(tokens.map((t) => t.text + t.after).join('')).toBe('She gave us an advice, and we left.');
    expect(marks).toEqual([{ wrong: 'an advice', right: ['some advice', 'advice'] }]);
    const part: Part = { kind: 'spot', items: [{ n: '1', text, w: [''] }] };
    const ok = (a: Answers) => marksOf(part, 0, a)[0]!.ok;
    expect(ok({ '0.1.3': 'some advice' })).toBe(true);
    expect(ok({ '0.1.4': 'advice' })).toBe(true);
    // only the wrong word is written again
    expect(ok({ '0.1.3': 'some' })).toBe(true);
    expect(ok({ '0.1.3': 'the' })).toBe(false);
    expect(ok({ '0.1.2': 'some advice' })).toBe(false);
  });

  it('with {braces} only those parts can be pressed', () => {
    const { tokens, marks } = spotText('The guide gave us {some} {[useful advices>useful advice]}.');
    expect(tokens.filter((t) => t.pick).map((t) => t.text)).toEqual(['some', 'useful advices']);
    expect(marks[0]!.right).toEqual(['useful advice']);
  });
});

it('keeps what was written; a sheet started again is emptied, not removed, so the copy in the account does not bring it back', () => {
  expect(readSaved('1.5')).toBeUndefined();
  writeSaved('1.5', { answers: { '0.1': 'cultural' } });
  expect(readSaved('1.5')).toMatchObject({ answers: { '0.1': 'cultural' } });
  writeSaved('1.5', undefined);
  expect(readSaved('1.5')).toMatchObject({ answers: {} });
});
