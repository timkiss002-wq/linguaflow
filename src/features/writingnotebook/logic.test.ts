import { expect, it } from 'vitest';
import { buildRound, clozeOf, firstLetters, parsePaste, validateRow } from './logic';
import type { WritingSentence } from './api';

const word = (o: Partial<WritingSentence>): WritingSentence => ({
  id: 'x', user_id: 'u', phrase_en: 'substantial government funding', phrase_vi: 'khoản ngân sách đáng kể',
  sentence_vi: 'Mặc dù giáo dục miễn phí đòi hỏi chính phủ phải chi một khoản ngân sách đáng kể, nó có thể mang lại cơ hội học tập bình đẳng.',
  sentence_en: 'Although free education requires substantial government funding, it can provide equal opportunities for disadvantaged students.',
  topic: null, level: 0, wrong_count: 0, last_practiced_at: null, created_at: '2026-12-01T00:00:00Z', ...o,
});

it('blanks the phrase out of the English sentence', () => {
  expect(clozeOf(word({}))).toEqual({ before: 'Although free education requires ', answer: 'substantial government funding', after: ', it can provide equal opportunities for disadvantaged students.' });
});

it('rejects a sentence that does not contain the phrase', () => {
  expect(validateRow({ phrase_en: 'x y', phrase_vi: 'a', sentence_vi: 'a', sentence_en: 'nothing here' })).toBe('missing');
  expect(validateRow({ phrase_en: 'Substantial Government Funding', phrase_vi: 'a', sentence_vi: 'a', sentence_en: word({}).sentence_en })).toBeNull();
});

it('parses tab- and pipe-separated lines and reports the skipped ones', () => {
  const w = word({});
  const { rows, skipped } = parsePaste(`${w.phrase_en}\t${w.phrase_vi}\t${w.sentence_vi}\t${w.sentence_en}\nthiếu cột | a\n${w.phrase_en} | ${w.phrase_vi} | ${w.sentence_vi} | ${w.sentence_en}`);
  expect(rows).toHaveLength(1);
  expect(skipped.map((s) => s.line)).toEqual([2, 3]);
});

it('practises never-seen phrases first, then the lowest level', () => {
  const round = buildRound([word({ id: 'a', level: 3, last_practiced_at: '2026-12-02T00:00:00Z' }), word({ id: 'b', level: 1, last_practiced_at: '2026-12-02T00:00:00Z' }), word({ id: 'c' })]);
  expect(round.map((w) => w.id)).toEqual(['c', 'b', 'a']);
  expect(buildRound([word({ id: 'a' }), word({ id: 'b' })], { ids: ['b', 'a'] }).map((w) => w.id)).toEqual(['b', 'a']);
});

it('gives first-letter hints per word', () => {
  expect(firstLetters('government funding')).toBe('g_________ f______');
});
