import { describe, expect, it } from 'vitest';
import { COURSE, COURSE_WORDS } from './course';

describe('Korean TOPIK I course vocabulary', () => {
  it('teaches each word and each grammar pattern once, in one session only', () => {
    expect(new Set(COURSE_WORDS.map((w) => w.ko)).size).toBe(COURSE_WORDS.length);
    const patterns = COURSE.flatMap((l) => l.grammar.map((g) => g.pattern));
    expect(new Set(patterns).size).toBe(patterns.length);
  });
  it('uses ids that carry the session number', () => {
    for (const l of COURSE) for (const [i, w] of l.words.entries()) expect(w.id).toBe(`ko-t${String(l.n).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
  });
});
