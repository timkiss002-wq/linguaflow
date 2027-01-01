import de from '../../../content/de/scenes.json';
import ko from '../../../content/ko/scenes.json';
import type { Scene } from '@/lib/grammar-ways';

/** The Korean and German conversations by situation (content/ko|de/scenes.txt). `after`: the lesson whose words and grammar open it. */
export interface CourseScene extends Scene {
  about: string;
  after: number;
}
const CAST: Record<string, { look: string; voice: Scene['voice'] }> = {
  지수: { look: 'Linh', voice: 'female' },
  민수: { look: 'Nam', voice: 'male' },
  '김 선생님': { look: 'doctor', voice: 'male' },
  Anna: { look: 'Linh', voice: 'female' },
  Max: { look: 'Nam', voice: 'male' },
  'Frau Berg': { look: 'Mai', voice: 'female' },
  'Herr Berg': { look: 'doctor', voice: 'male' },
};
const load = (lang: 'ko' | 'de', list: unknown[]) => (list as CourseScene[]).map((s) => ({ ...s, lang, ...CAST[s.who]! }));
export const KO_SCENES: CourseScene[] = load('ko', ko.scenes);
export const DE_SCENES: CourseScene[] = load('de', de.scenes);

/** The lesson up to which every lesson has its words and grammar done. */
export function reached(done: (lesson: number, part: 'words' | 'grammar') => boolean, lessons: number): number {
  let n = 0;
  while (n < lessons && done(n + 1, 'words') && done(n + 1, 'grammar')) n++;
  return n;
}
