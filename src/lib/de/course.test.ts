import { describe, expect, it } from 'vitest';
import { COURSE, grammarByKey, grammarQuestions, lessonOfWord, markTyped, soundQuestions, talkQuestions, WORDS, wordQuestions } from './course';
import { EMPTY, lessonOpen, nextLesson, openFixes, parseProgress, partKey, withFixes, withPart, type DeProgress } from './progress';
import { SOUND_LESSONS } from './sounds';

describe('the German course', () => {
  it('has 30 lessons of 10 words, and every noun shows its article', () => {
    expect(COURSE.map((l) => l.n)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(300);
    for (const w of WORDS) {
      expect(COURSE[lessonOfWord(w.id) - 1]!.words).toContain(w);
      if (/^(der|die|das) /.test(w.de)) expect(w.art).toBe(w.de.slice(0, 3));
    }
  });
  it('asks questions with one right answer among different options', () => {
    const all = [
      ...COURSE.flatMap((l) => [...wordQuestions(l.words, 5), ...grammarQuestions(l, 5), ...talkQuestions(l, 5)]),
      ...SOUND_LESSONS.flatMap((l) => soundQuestions(l, 5)),
    ];
    for (const q of all) {
      if (q.kind === 'choice') {
        expect(new Set(q.options).size, `${q.key} ${q.options.join('|')}`).toBe(q.options.length);
        expect(q.options.length, q.key).toBeGreaterThanOrEqual(3);
        expect(q.options[q.answer], q.key).toBeTruthy();
      } else if (q.kind === 'tiles') {
        expect([...q.tiles].sort()).toEqual([...q.answer].sort());
        expect(q.tiles).not.toEqual(q.answer);
      } else if (q.kind === 'mistake') expect([...q.pieces.slice(0, q.answer), q.right, ...q.pieces.slice(q.answer + 1)].join(' ').replace(/ ([.!?,])/g, '$1')).toBe(q.say.replace(/\s+/g, ' ').trim());
    }
  });
  it('shows a meaning once among the options of its lesson', () => {
    for (const l of COURSE) expect(new Set(l.words.map((w) => w.vi)).size, `bài ${l.n}`).toBe(10);
  });
  it('finds a grammar question again by its key', () => {
    const q = grammarQuestions(COURSE[11]!, 1)[0]!;
    expect(grammarByKey(q.key, 99)?.key).toBe(q.key);
    expect(grammarByKey('99:q1', 1)).toBeUndefined();
  });
});

describe('marking a typed German word', () => {
  it('takes ae oe ue ss and any capitals', () => {
    for (const t of ['die Küche', 'die kueche', ' Die  KÜCHE ']) expect(markTyped('die Küche', t)).toEqual({ ok: true });
    expect(markTyped('weiß', 'weiss').ok).toBe(true);
  });
  it('lets the article be left out, but not be wrong', () => {
    expect(markTyped('der Tisch', 'tisch')).toMatchObject({ ok: true, note: expect.stringContaining('der Tisch') as string });
    expect(markTyped('der Tisch', 'die Tisch')).toMatchObject({ ok: false, note: expect.stringContaining('mạo từ') as string });
  });
  it('points out missing dots', () => {
    expect(markTyped('schön', 'schon')).toMatchObject({ ok: false, note: expect.stringContaining('ä ö ü') as string });
    expect(markTyped('schön', 'gut')).toEqual({ ok: false });
  });
});

describe('German progress', () => {
  const r = { score: 5, total: 10, at: '2027-01-01T03:00:00Z' };
  const done = (n: number, p: DeProgress = EMPTY) => (['words', 'grammar', 'talk'] as const).reduce((q, part) => withPart(q, partKey(n, part), r), p);
  it('opens a lesson when the one before is finished', () => {
    expect(lessonOpen(EMPTY, 1)).toBe(true);
    expect(lessonOpen(withPart(EMPTY, '1:words', r), 2)).toBe(false);
    expect(lessonOpen(done(1), 2)).toBe(true);
    expect(nextLesson(done(1))?.n).toBe(2);
  });
  it('keeps the best score of a part', () => {
    expect(withPart(withPart(EMPTY, '1:words', { ...r, score: 9 }), '1:words', r).parts['1:words']!.score).toBe(9);
  });
  it('asks a missed grammar question again from the next day until it is right', () => {
    const p = withFixes(EMPTY, ['1:q0', '1:q1'], { '1:q0': 1 }, '2027-01-01T03:00:00Z');
    expect(openFixes(p, '2027-01-01')).toEqual([]);
    expect(openFixes(p, '2027-01-02')).toEqual(['1:q0']);
    expect(openFixes(withFixes(p, ['1:q0'], {}, '2027-01-02T03:00:00Z'), '2027-01-03')).toEqual([]);
  });
  it('survives a broken copy', () => {
    expect(parseProgress('{oops')).toEqual(EMPTY);
    expect(parseProgress('{"parts":{}}')).toEqual(EMPTY);
  });
});
