import sceneData from '../../../content/zh/scenes.json';
import type { Scene } from '@/lib/grammar-ways';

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
