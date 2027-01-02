import { describe, expect, it } from 'vitest';
import vocab from '../../../content/roadmap/vocab.json';
import { exerciseFor } from '@/features/vocabulary/typing';
import { notebookWord } from '@/test/fakeNotebook';
import { readyExample, withExample } from './examples';

describe('ready-made examples', () => {
  it('every English word of the path has an example', () => {
    expect((vocab.words as { t: string; ex?: string }[]).filter((w) => !w.ex?.trim()).map((w) => w.t)).toEqual([]);
  });

  it('fills a saved English word that has no sentence, whatever its case', () => {
    expect(withExample(notebookWord('Seat Belt')).examples).toEqual(['Always wear your seat belt in the car.']);
  });

  it('lets the fill-in-the-sentence exercise use it', () => {
    const w = notebookWord('hinder', { typing_level: 4 });
    expect(exerciseFor(w).mode).toBe('meaning');
    expect(exerciseFor(withExample(w))).toMatchObject({ mode: 'cloze', cloze: { answer: 'hinder' } });
  });

  it("keeps the learner's own sentences, and leaves Chinese and unknown words alone", () => {
    for (const w of [
      notebookWord('hinder', { examples: ['Rain hindered us.'] }),
      notebookWord('hinder', { context_sentence: 'Rain hindered us.' }),
      notebookWord('hinder', { language: 'zh' }),
      notebookWord('zzz'),
    ])
      expect(withExample(w)).toBe(w);
    expect(readyExample('zzz')).toBeUndefined();
  });
});
