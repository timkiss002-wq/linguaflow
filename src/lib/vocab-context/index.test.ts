import { describe, expect, it } from 'vitest';
import roadmap from '../../../content/roadmap/vocab.json';
import set1 from '../../../content/exercise-sets/set-1.json';
import set2 from '../../../content/exercise-sets/set-2.json';
import { locateQuote } from '@/lib/ielts/locate';
import { makeCloze } from '@/lib/vocab/cloze';
import { normalizePos } from '@/lib/vocab/pos';
import { PARTS, VOCAB_SETS, clearGap, gapId, paraphraseRows, putAnswer, setSize, splitSummary, toVocabRows, type ParaRow } from '.';

const known = new Set(roadmap.words.map((w) => w.t.trim().toLowerCase()));
const everyRow = (set: (typeof VOCAB_SETS)[number]): ParaRow[] => paraphraseRows(set, () => true, {});

describe.each(VOCAB_SETS.map((s) => [s.title, s] as const))('content of %s', (_, set) => {
  it('has 10 + 10 + 8 + 6 questions', () => {
    expect([set.closest.length, set.opposite.length, set.cloze.items.length, set.summary.questions.length]).toEqual([10, 10, 8, 6]);
    expect(setSize(set)).toBe(34);
  });

  it('asks about words of the learner’s list, with four different options and their meanings', () => {
    for (const q of [...set.closest, ...set.opposite]) {
      expect(known, q.t).toContain(q.t.toLowerCase());
      expect(q.q.match(/<u>[^<]+<\/u>/g), q.id).toHaveLength(1);
      expect(new Set(q.o).size, q.id).toBe(4);
      expect(q.g, q.id).toHaveLength(4);
      expect(q.o[q.a], q.id).toBeTruthy();
    }
    for (const r of everyRow(set)) expect(known, r.t).toContain(r.t.toLowerCase());
    for (const v of set.summary.vocab) expect(known, v.w).toContain(v.w.toLowerCase());
  });

  it('does not give the answer away by its letter', () => {
    for (const part of [set.closest, set.opposite, set.cloze.items]) {
      const letters = [0, 1, 2, 3].map((k) => part.filter((q) => q.a === k).length);
      expect(Math.max(...letters) - Math.min(...letters)).toBeLessThanOrEqual(1);
    }
  });

  it('numbers the gaps of the text like its questions', () => {
    const inText = [...set.cloze.text.matchAll(/\(\d+\) _+/g)].map((m) => m[0].split(' ')[0]);
    expect(inText).toEqual(set.cloze.items.map((q) => q.q));
    for (const q of set.cloze.items) expect(new Set(q.o).size, q.id).toBe(4);
    expect(set.cloze.vi.length).toBeGreaterThan(200);
  });

  it('has a summary whose answers are in the box once and can be found in the passage', () => {
    const { text, box, questions, passage } = set.summary;
    expect(splitSummary(text).filter((p) => p.t === 'gap').map((p) => p.n)).toEqual(questions.map((q) => q.n));
    expect(new Set(box.map((b) => b.t)).size).toBe(11);
    const filled = questions.reduce((s, q) => s.replace(`[${q.n}]`, q.answer), text);
    for (const q of questions) {
      expect(box.filter((b) => b.t === q.answer), `${q.n}`).toHaveLength(1);
      expect(filled, `${q.n}`).toContain(q.text);
      expect(q.text).toContain(q.answer);
      const at = locateQuote(passage, q.evidence);
      expect(at, `evidence ${q.n}`).not.toBeNull();
      for (const [inQuestion, inPassage] of q.keys!) {
        expect(q.text, `${q.n}`).toContain(inQuestion);
        expect(at!.sentence, `${q.n}`).toContain(inPassage);
      }
    }
  });

  it('gives every paraphrase a type and a sentence it can be reviewed in', () => {
    const words = everyRow(set).flatMap((r) => [...r.syn, ...r.ant]);
    expect(new Set(words.map((w) => w.w.toLowerCase())).size).toBe(words.length);
    for (const w of words) {
      expect(normalizePos(w.pos), w.w).not.toBeNull();
      expect(makeCloze(w.ex, w.w, 'en'), w.w).not.toBeNull();
    }
    // every tested word teaches at least one new way to say it
    for (const r of everyRow(set)) expect(r.syn.length + r.ant.length, r.t).toBeGreaterThan(0);
  });
});

it('has question ids that no other set uses', () => {
  const ids = [
    ...[set1, set2].flatMap((s) => s.parts.flatMap((p) => p.items.map((i) => i.id))),
    ...VOCAB_SETS.flatMap((s) => [...s.closest, ...s.opposite, ...s.cloze.items].map((q) => q.id)),
    ...VOCAB_SETS.flatMap((s) => s.summary.questions.map((q) => gapId(s, q.n))),
  ];
  expect(new Set(ids).size).toBe(ids.length);
});

describe('paraphrase table', () => {
  const set = VOCAB_SETS[0]!;
  it('opens with the parts that are done, words answered wrong first', () => {
    expect(paraphraseRows(set, () => false, {})).toEqual([]);
    const rows = paraphraseRows(set, (p) => p === PARTS[0].id, { [set.closest[3]!.id]: 1 });
    expect(rows).toHaveLength(10);
    expect(rows[0]).toMatchObject({ t: set.closest[3]!.t, missed: true });
    expect(rows.slice(1).every((r) => !r.missed)).toBe(true);
  });

  it('turns new words into notebook rows with their sentence and what they paraphrase', () => {
    const row: ParaRow = {
      t: 'curb',
      vi: 'hạn chế',
      syn: [{ w: 'restrict', pos: 'verb', vi: 'hạn chế', ex: 'The law will restrict plastic bags.' }],
      ant: [{ w: 'encourage', pos: 'verb', vi: 'khuyến khích', ex: 'Parents encourage reading.' }],
    };
    expect(toVocabRows([row, row])).toEqual([
      { term: 'restrict', meaning_vi: 'hạn chế', topic: 'IELTS paraphrase', part_of_speech: 'verb', reading: null, context_sentence: 'The law will restrict plastic bags.', examples: ['Cùng nghĩa với “curb” (hạn chế)'] },
      { term: 'encourage', meaning_vi: 'khuyến khích', topic: 'IELTS paraphrase', part_of_speech: 'verb', reading: null, context_sentence: 'Parents encourage reading.', examples: ['Trái nghĩa với “curb” (hạn chế)'] },
    ]);
  });
});

describe('filling the gaps', () => {
  it('moves a phrase, swaps two phrases and clears a gap', () => {
    const one = putAnswer({}, 29, 'a');
    expect(one).toEqual({ 29: 'a' });
    expect(putAnswer(one, 30, 'a')).toEqual({ 30: 'a' });
    expect(putAnswer({ 29: 'a', 30: 'b' }, 29, 'b')).toEqual({ 29: 'b', 30: 'a' });
    // the phrase that was there goes back to the box
    expect(putAnswer(one, 29, 'c')).toEqual({ 29: 'c' });
    expect(putAnswer(one, 29, 'a')).toEqual({ 29: 'a' });
    expect(clearGap({ 29: 'a', 30: 'b' }, 29)).toEqual({ 30: 'b' });
  });
});
