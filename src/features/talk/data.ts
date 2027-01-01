import type { Place } from '@/lib/grammar-ways';

/** One conversation of a lesson, as TalkRun plays it. */
export interface TalkData {
  lang: 'de' | 'ko';
  place: Place;
  /** the other person: name as shown, a word about them, their looks and how high their voice is */
  who: string;
  about?: string;
  look: string;
  pitch: number;
  seed: number;
  /** `wrong`: replies that do not fit, for the learner's lines */
  lines: { me: boolean; text: string; vi: string; wrong?: string[] }[];
}
