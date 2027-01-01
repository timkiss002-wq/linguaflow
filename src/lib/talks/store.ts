import type { Scene } from '@/lib/grammar-ways';
import { localStore } from '@/lib/sync/localStore';

/** Which conversations by situation were had, per site; copied to the account (lib/sync/merge.ts). */
export interface TalkRecord {
  /** how many times it was had to the end */
  times: number;
  /** points chosen wrong the last time */
  slips: string[];
  at: string;
}
export type TalkStore = Record<string, TalkRecord>;
export const parseTalks = (raw: string | null): TalkStore => {
  try {
    const v: unknown = JSON.parse(raw ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as TalkStore) : {};
  } catch {
    return {};
  }
};
export const withTalk = (x: TalkStore, id: string, slips: string[], at: string): TalkStore => ({ ...x, [id]: { times: (x[id]?.times ?? 0) + 1, slips, at } });

/** The one to have now among the open ones: the first not had yet, else one with slips, else the one had longest ago. */
export function nextScene<S extends Scene>(x: TalkStore, open: S[]): S | undefined {
  const old = [...open].sort((a, b) => (x[a.id]?.at ?? '').localeCompare(x[b.id]?.at ?? ''));
  return open.find((s) => !x[s.id]) ?? old.find((s) => x[s.id]!.slips.length) ?? old[0];
}

export const TALKS = { zh: localStore('zh-talk:v1', parseTalks), ko: localStore('ko-talk:v1', parseTalks), de: localStore('de-talk:v1', parseTalks) };
