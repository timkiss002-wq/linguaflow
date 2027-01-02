import { describe, expect, it } from 'vitest';
import { exercisesFor } from '@/lib/book';
import { checkWrite } from '@/lib/practice/items';
import { GROUPS, STRUCTURES, movedTopic, quizItems, rewriteItems, structureById } from './structures';

describe('IELTS structures', () => {
  it('has 20 structures in five groups, each with its formulas, the ZIM lesson it follows and its exercises', () => {
    expect(GROUPS).toHaveLength(5);
    expect(new Set(STRUCTURES.map((s) => s.id)).size).toBe(20);
    for (const s of STRUCTURES) {
      expect(s.source.url, s.id).toMatch(/^https:\/\/zim\.vn\//);
      expect(s.formulas.length, s.id).toBeGreaterThanOrEqual(3);
      expect(s.examples.length, s.id).toBeGreaterThanOrEqual(3);
      for (const m of s.mistakes) expect(m.wrong, s.id).not.toBe(m.right);
      expect(s.quiz, s.id).toHaveLength(10);
      expect(s.rewrite, s.id).toHaveLength(4);
    }
  });

  it('asks for one gap or the correct sentence, with four different options and a reason', () => {
    for (const q of STRUCTURES.flatMap(quizItems)) {
      if (!q.q.startsWith('Which sentence')) expect(q.q.split('___'), q.q).toHaveLength(2);
      expect(new Set(q.o.map((o) => o.toLowerCase())).size, q.q).toBe(4);
      expect(q.o[q.a], q.q).toBeTruthy();
      expect(q.w.length, q.q).toBeGreaterThan(10);
    }
  });

  it('accepts every model answer of a rewritten sentence, but not the sentence that was given', () => {
    for (const r of STRUCTURES.flatMap(rewriteItems)) {
      for (const a of r.en) expect(checkWrite(r, a, false).verdict, a).toBe('correct');
      expect(checkWrite(r, r.prompt, false).verdict, r.prompt).toBe('wrong');
      // the beginning is printed already, so the rest is enough
      if (r.start) expect(checkWrite(r, r.en[0]!.slice(r.start.length), false).verdict, r.en[0]).toBe('correct');
    }
  });

  it('leads the links of the topics deleted on 02/01/2027 to a structure that exists', () => {
    for (const old of ['nouns-articles', 'present-simple', 'passive', 'relative', 'trends']) expect(structureById(movedTopic(old)), old).toBeDefined();
    expect(movedTopic('tenses')).toBeUndefined();
  });

  it('has exercises in the coursebook for most structures', () => {
    expect(STRUCTURES.filter((s) => exercisesFor(s.id).length).length).toBeGreaterThanOrEqual(15);
  });
});
