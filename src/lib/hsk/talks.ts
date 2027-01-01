import sceneData from '../../../content/zh/scenes.json';
import type { Scene } from '@/lib/grammar-ways';
import { localStore } from '@/lib/sync/localStore';

/**
 * The conversations of the Chinese site (/zh/hoi-thoai), in the order in which they open. A conversation opens when every word of
 * the road in it has been learnt, like the gap-fill sentences.
 */
export interface ZhScene extends Scene {
  about: string;
  /** ids of the words of the road it uses */
  need: string[];
}
const CAST: Record<string, { look: string; voice: Scene['voice'] }> = {
  小林: { look: 'Linh', voice: 'female' },
  小美: { look: 'Mai', voice: 'female' },
  小明: { look: 'Nam', voice: 'male' },
  大卫: { look: 'David', voice: 'male' },
  王老师: { look: 'teacher', voice: 'female' },
  李大夫: { look: 'doctor', voice: 'male' },
};
export const ZH_SCENES: ZhScene[] = (sceneData.scenes as unknown as ZhScene[]).map((s) => ({ ...s, lang: 'zh', ...CAST[s.who]! }));
export const zhScene = (id: string | undefined) => ZH_SCENES.find((s) => s.id === id);

/** Words still to learn before a conversation opens. */
export const missingFor = (s: ZhScene, learnt: Set<string>) => s.need.filter((id) => !learnt.has(id));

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

/** The one to have now: the first open one not had yet, else one with slips, else the one had longest ago. */
export function nextTalk(x: TalkStore, learnt: Set<string>): ZhScene | undefined {
  const open = ZH_SCENES.filter((s) => !missingFor(s, learnt).length);
  const old = [...open].sort((a, b) => (x[a.id]?.at ?? '').localeCompare(x[b.id]?.at ?? ''));
  return open.find((s) => !x[s.id]) ?? old.find((s) => x[s.id]!.slips.length) ?? old[0];
}

const store = localStore('zh-talk:v1', parseTalks);
export const useTalks = store.useValue;
export const useSaveTalks = store.useSave;
