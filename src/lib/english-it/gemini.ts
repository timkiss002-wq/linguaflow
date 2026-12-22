import { z } from 'zod';
import { normalise } from './index';

/**
 * AI marking with the learner's own free Gemini key. The key is typed into the app, stays in this browser (it is not
 * one of the synced progress keys) and goes only to Google, in a header.
 */
export const KEY_STORE = 'lf.gemini.key';
export const MODEL_STORE = 'lf.gemini.model';
export const USAGE_STORE = 'lf.gemini.usage';
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const MIN_BATCH = 5;
export const MAX_BATCH = 10;

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';

export interface Usage {
  /** Google's quota day (Pacific time) */
  day: string;
  tokens: number;
  calls: number;
  blockedUntil?: number;
  /** day = the day's free quota is used up; minute = too many calls in a short time */
  reason?: 'day' | 'minute';
}

const get = (k: string) => {
  try {
    return localStorage.getItem(k) ?? '';
  } catch {
    return '';
  }
};
const set = (k: string, v: string) => {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    /* private mode */
  }
};

export const readKey = () => get(KEY_STORE);
export const readModel = () => get(MODEL_STORE) || DEFAULT_MODEL;

const pacificDay = (now: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', dateStyle: 'short' }).format(now);

/** The free daily quota starts again at midnight Pacific time. */
export function nextReset(now: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return now + (86400 - (p.hour! * 3600 + p.minute! * 60 + p.second!)) * 1000;
}

export function readUsage(now = Date.now()): Usage {
  const fresh: Usage = { day: pacificDay(now), tokens: 0, calls: 0 };
  try {
    const u = JSON.parse(get(USAGE_STORE) || 'null') as Usage | null;
    if (!u || u.day !== fresh.day) return fresh;
    return u.blockedUntil && u.blockedUntil <= now ? { day: u.day, tokens: u.tokens, calls: u.calls } : u;
  } catch {
    return fresh;
  }
}
const saveUsage = (u: Usage) => set(USAGE_STORE, JSON.stringify(u));

/** A new key or model has its own quota, so an old block no longer applies. */
export function saveSettings(key: string, model: string) {
  const changed = key.trim() !== readKey() || (model.trim() || DEFAULT_MODEL) !== readModel();
  set(KEY_STORE, key.trim());
  set(MODEL_STORE, model.trim() === DEFAULT_MODEL ? '' : model.trim());
  if (changed) saveUsage({ ...readUsage(), blockedUntil: undefined, reason: undefined });
}

export interface ToMark {
  id: string;
  model: string;
  typed: string;
}
export interface Mark {
  ok: boolean;
  fix?: string;
  why?: string;
}

const clean = (s: string) => s.replace(/[|\r\n]+/g, ' ').trim().slice(0, 300);

/**
 * One short prompt for the whole batch. The reply lists only the wrong sentences, so right ones cost no output tokens.
 */
export function buildBody(batch: ToMark[]) {
  const text = `Mark basic English sentences. Each line: number|reference|student.
Accept any correct sentence with the same meaning and time. Ignore capitals and final punctuation.
Return JSON for WRONG lines only: [{"i":number,"f":"student sentence with minimal fixes","w":"lỗi, tiếng Việt, tối đa 15 từ"}]. None wrong: []
${batch.map((b, n) => `${n + 1}|${clean(b.model)}|${clean(b.typed)}`).join('\n')}`;
  return { contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 300 + batch.length * 100 } };
}

const Reply = z.array(z.object({ i: z.coerce.number().int(), f: z.string(), w: z.string() }));

export function parseMarks(text: string, batch: ToMark[]): Record<string, Mark> {
  const rows = Reply.parse(JSON.parse(text));
  if (rows.some((r) => r.i < 1 || r.i > batch.length)) throw new Error('bad index');
  return Object.fromEntries(
    batch.map((b, n) => {
      const r = rows.find((x) => x.i === n + 1);
      // a "correction" that changes nothing is not a mistake
      return [b.id, r && normalise(r.f) !== normalise(b.typed) ? { ok: false, fix: r.f, why: r.w } : { ok: true }];
    }),
  );
}

/** Tells "today's quota is used up" from "too many calls this minute" in a 429 answer. */
export function readLimit(body: unknown, now: number): { reason: 'day' | 'minute'; until: number } {
  const text = JSON.stringify(body ?? '');
  if (/PerDay/i.test(text)) return { reason: 'day', until: nextReset(now) };
  const wait = Number(/"retryDelay":"(\d+)/.exec(text)?.[1] ?? 60);
  return { reason: 'minute', until: now + Math.max(5, wait + 1) * 1000 };
}

export class GeminiError extends Error {}

async function explain(res: Response): Promise<GeminiError> {
  const body: unknown = await res.json().catch(() => null);
  if (res.status === 429) {
    const { reason, until } = readLimit(body, Date.now());
    saveUsage({ ...readUsage(), blockedUntil: until, reason });
    return new GeminiError(reason === 'day' ? 'Đã hết token miễn phí hôm nay.' : 'Gửi quá nhanh, đợi một chút rồi chấm lại.');
  }
  if (res.status === 404) return new GeminiError('Không tìm thấy model này. Mở phần cài đặt Gemini và đổi tên model.');
  if ([400, 401, 403].includes(res.status)) return new GeminiError('API key không dùng được. Kiểm tra lại hoặc tạo key mới trong Google AI Studio.');
  return new GeminiError('Gemini đang bận. Câu trả lời vẫn được giữ, thử lại sau ít phút.');
}

async function call(url: string, key: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(45_000) });
  } catch {
    throw new GeminiError('Không kết nối được tới Gemini. Kiểm tra mạng rồi thử lại.');
  }
  if (!res.ok) throw await explain(res);
  return res;
}

/** Looks the model up with the key: proves both work and uses no tokens. */
export async function testKey(key: string, model: string) {
  await call(BASE + encodeURIComponent(model.trim() || DEFAULT_MODEL), key.trim());
}

export async function markBatch(batch: ToMark[]): Promise<Record<string, Mark>> {
  if (readUsage().blockedUntil) throw new GeminiError('Đang tạm khóa vì hết lượt.');
  const res = await call(`${BASE}${encodeURIComponent(readModel())}:generateContent`, readKey(), { method: 'POST', body: JSON.stringify(buildBody(batch)) });
  const data = (await res.json().catch(() => null)) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; usageMetadata?: { totalTokenCount?: number } } | null;
  const u = readUsage();
  saveUsage({ ...u, tokens: u.tokens + (data?.usageMetadata?.totalTokenCount ?? 0), calls: u.calls + 1 });
  try {
    return parseMarks((data?.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join(''), batch);
  } catch {
    throw new GeminiError('AI trả lời không đọc được. Câu trả lời vẫn được giữ, bấm chấm lại.');
  }
}
