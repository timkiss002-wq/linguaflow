import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AI_SETS, EXERCISES, sameAnswer } from './index';
import { buildBody, markBatch, nextReset, parseMarks, readLimit, readUsage, saveSettings } from './gemini';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const batch = [
  { id: 'a', model: 'I bought it last year.', typed: 'I have bought it last year' },
  { id: 'b', model: 'We use robots.', typed: 'We are using robots' },
];
const reply = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

it('has every question, an answer among the options, and sets of 10', () => {
  expect(EXERCISES.map((e) => e.items.length)).toEqual([10, 8, 11, 6, 4]);
  for (const e of EXERCISES) for (const i of e.items) if (e.kind === 'choice') expect(i.o).toContain(i.a[0]);
  for (const s of AI_SETS) {
    expect(s.items).toHaveLength(10);
    for (const id of s.after) expect(EXERCISES.some((e) => e.id === id)).toBe(true);
  }
});

it('wants the same words as the key, ignoring only capitals, spaces, quotes, short forms and -ize', () => {
  expect(sameAnswer(' Modernize ', ['modernise'])).toBe(true);
  expect(sameAnswer("haven’t finished", ['have not finished'])).toBe(true);
  expect(sameAnswer('we visited a smart factory last month', ['We visited a smart factory last month.'])).toBe(true);
  expect(sameAnswer('has develop', ['has developed'])).toBe(false);
  expect(sameAnswer('store', ['storage'])).toBe(false);
  expect(sameAnswer('', ['x'])).toBe(false);
});

it('sends a short prompt and reads marks for wrong lines only', () => {
  expect(buildBody(batch).contents[0]!.parts[0]!.text).toContain('2|We use robots.|We are using robots');
  expect(parseMarks('[{"i":1,"f":"I bought it last year","w":"last year dùng quá khứ đơn"}]', batch)).toEqual({ a: { ok: false, fix: 'I bought it last year', why: 'last year dùng quá khứ đơn' }, b: { ok: true } });
  expect(parseMarks('[{"i":2,"f":"We are using robots.","w":"x"}]', batch).b).toEqual({ ok: true });
  expect(() => parseMarks('[{"i":9,"f":"x","w":"y"}]', batch)).toThrow();
});

it('counts tokens from the answer', async () => {
  saveSettings('k', '');
  reply(200, { candidates: [{ content: { parts: [{ text: '[]' }] } }], usageMetadata: { totalTokenCount: 321 } });
  expect(await markBatch(batch)).toEqual({ a: { ok: true }, b: { ok: true } });
  expect(readUsage()).toMatchObject({ tokens: 321, calls: 1 });
});

it('locks until the next quota day when the daily quota is used up, and stops calling', async () => {
  saveSettings('k', '');
  reply(429, { error: { status: 'RESOURCE_EXHAUSTED', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } });
  await expect(markBatch(batch)).rejects.toThrow('Đã hết token miễn phí hôm nay');
  expect(readUsage().reason).toBe('day');
  await expect(markBatch(batch)).rejects.toThrow();
  expect(fetch).toHaveBeenCalledTimes(1);
  saveSettings('new-key', '');
  expect(readUsage().blockedUntil).toBeUndefined();
});

it('waits only as long as asked after a per-minute limit, and knows Pacific midnight', () => {
  expect(readLimit({ details: [{ retryDelay: '20s' }] }, 0)).toEqual({ reason: 'minute', until: 21_000 });
  expect(new Date(nextReset(Date.parse('2026-12-22T02:44:00Z'))).toISOString()).toBe('2026-12-22T08:00:00.000Z');
});
