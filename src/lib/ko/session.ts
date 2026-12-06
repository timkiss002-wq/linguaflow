import { shuffle } from '@/lib/hsk/session';
import { ITEMS, practiceBlock, type KoItem } from './hangul';

/**
 * A lesson or review of Hangul goes 10 items at a time through four rounds (every item in round 1, then round 2 …;
 * from round 2 the order is shuffled), like the Chinese site:
 *   1. listen → pick the letter (4 choices),
 *   2. look at the letter → pick how it sounds,
 *   3. listen → type it,
 *   4. build a syllable block with it (words: read the meaning → type the word).
 */
export type KoStep = 'hear' | 'read' | 'type' | 'build';
export const KO_STEPS: KoStep[] = ['hear', 'read', 'type', 'build'];
export const KO_STEP_INFO: Record<KoStep, { n: number; title: string; help: string }> = {
  hear: { n: 1, title: 'Nghe → chọn chữ', help: 'Nghe rồi chọn chữ đúng (phím 1–4).' },
  read: { n: 2, title: 'Nhìn chữ → chọn cách đọc', help: 'Nhìn chữ rồi chọn cách đọc đúng (phím 1–4).' },
  type: { n: 3, title: 'Nghe → gõ', help: 'Nghe rồi gõ lại bằng chữ Hàn (bàn phím Hàn hoặc bàn phím trên màn hình).' },
  build: { n: 4, title: 'Ghép khối', help: 'Ghép các chữ thành khối âm tiết rồi gõ ra.' },
};

export interface KoCard {
  item: KoItem;
  hear: { options: string[]; answer: number };
  read: { options: string[]; answer: number };
  /** what to type in step 4 and what to show/play for it */
  build: { text: string; say: string; prompt: 'listen' | 'meaning'; parts: string[] };
}

const readLabel = (i: KoItem) => (i.kind === 'word' ? i.meaning! : `${i.rom} · ${i.vi}`);

function choices(item: KoItem, label: (i: KoItem) => string, seed: number): { options: string[]; answer: number } {
  // same kind first (a vowel among vowels), nearest lessons first
  const others = ITEMS.filter((i) => i.id !== item.id && i.kind === item.kind && label(i) !== label(item));
  const near = [...others].sort((a, b) => Math.abs(a.lesson - item.lesson) - Math.abs(b.lesson - item.lesson));
  const wrong = shuffle(near.slice(0, 8), seed).slice(0, 3).map(label);
  const options = shuffle([label(item), ...wrong], seed + 3);
  return { options, answer: options.indexOf(label(item)) };
}

export function buildKoCard(item: KoItem, learnt: KoItem[], seed: number): KoCard {
  const blk = practiceBlock(item, learnt, seed);
  return {
    item,
    hear: choices(item, (i) => i.text, seed),
    read: choices(item, readLabel, seed + 11),
    build: blk ? { text: blk.text, say: blk.text, prompt: 'listen', parts: blk.parts } : { text: item.text, say: item.say, prompt: 'meaning', parts: [] },
  };
}

/** Hangul only: spaces and punctuation do not count; letters typed one by one equal the composed block. */
export const normalizeKo = (s: string) => s.normalize('NFC').replace(/[\s\p{P}\p{S}]/gu, '');

export { readLabel };
