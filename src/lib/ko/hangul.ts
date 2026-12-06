/**
 * Korean for a complete beginner: the Hangul alphabet in 8 short lessons, then the first words.
 * Sounds are described for a Vietnamese speaker. `say` is what the speech voice reads (a single letter would be
 * read by its name, so consonants are voiced with ㅏ, vowels with the silent ㅇ).
 */
export type KoKind = 'vowel' | 'consonant' | 'final' | 'word';

export interface KoItem {
  id: string;
  lesson: number;
  kind: KoKind;
  /** what is shown and what is typed */
  text: string;
  /** Revised Romanization */
  rom: string;
  /** how it sounds, for a Vietnamese speaker */
  vi: string;
  /** text given to the speech voice */
  say: string;
  /** words only: meaning */
  meaning?: string;
}

export interface KoLesson {
  n: number;
  title: string;
  intro: string;
}

export const LESSONS: KoLesson[] = [
  { n: 1, title: '10 nguyên âm cơ bản', intro: 'Nguyên âm dọc (ㅏ ㅑ ㅓ ㅕ ㅣ) và ngang (ㅗ ㅛ ㅜ ㅠ ㅡ). Thêm một vạch ngắn = thêm âm "y" phía trước.' },
  { n: 2, title: 'Phụ âm cơ bản (1)', intro: 'ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ. Đầu âm tiết ㄱ ㄷ ㅂ đọc nhẹ, giữa g/k, d/t, b/p.' },
  { n: 3, title: 'Phụ âm cơ bản (2)', intro: 'ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ. ㅇ đứng đầu thì câm, đứng cuối đọc "ng". ㅊ ㅋ ㅌ ㅍ bật hơi mạnh.' },
  { n: 4, title: 'Nguyên âm ghép (1)', intro: 'ㅐ ㅔ gần như cùng đọc "e"; ㅒ ㅖ là "ye". ㅘ ㅙ = ㅗ ghép với ㅏ / ㅐ.' },
  { n: 5, title: 'Nguyên âm ghép (2)', intro: 'ㅚ ㅞ đọc "uê", ㅝ "uơ", ㅟ "uy", ㅢ "ưi".' },
  { n: 6, title: 'Phụ âm căng', intro: 'ㄲ ㄸ ㅃ ㅆ ㅉ: viết đôi, đọc căng và gọn, không bật hơi — như "c", "t", "p" đanh trong tiếng Việt.' },
  { n: 7, title: 'Phụ âm cuối (받침)', intro: 'Phụ âm đặt dưới khối. Chỉ có 7 âm cuối: k, n, t, l, m, p, ng.' },
  { n: 8, title: 'Những từ đầu tiên', intro: 'Ghép chữ thành từ: chào hỏi, cảm ơn và vài từ Hán–Hàn nghe giống tiếng Việt.' },
];

const v = (id: string, lesson: number, text: string, rom: string, vi: string, say: string): KoItem => ({ id: `ko-${id}`, lesson, kind: 'vowel', text, rom, vi, say });
const c = (id: string, lesson: number, text: string, rom: string, vi: string, say: string): KoItem => ({ id: `ko-${id}`, lesson, kind: 'consonant', text, rom, vi, say });
const f = (id: string, text: string, rom: string, vi: string, say: string): KoItem => ({ id: `ko-${id}`, lesson: 7, kind: 'final', text, rom, vi, say });
const w = (id: string, text: string, rom: string, meaning: string, vi: string): KoItem => ({ id: `ko-${id}`, lesson: 8, kind: 'word', text, rom, vi, say: text, meaning });

export const ITEMS: KoItem[] = [
  v('a', 1, 'ㅏ', 'a', 'a', '아'),
  v('ya', 1, 'ㅑ', 'ya', 'ya', '야'),
  v('eo', 1, 'ㅓ', 'eo', 'ơ (miệng mở, gần "o")', '어'),
  v('yeo', 1, 'ㅕ', 'yeo', 'yơ', '여'),
  v('o', 1, 'ㅗ', 'o', 'ô (tròn môi)', '오'),
  v('yo', 1, 'ㅛ', 'yo', 'yô', '요'),
  v('u', 1, 'ㅜ', 'u', 'u', '우'),
  v('yu', 1, 'ㅠ', 'yu', 'yu', '유'),
  v('eu', 1, 'ㅡ', 'eu', 'ư', '으'),
  v('i', 1, 'ㅣ', 'i', 'i', '이'),

  c('g', 2, 'ㄱ', 'g/k', 'giữa "c" và "g" (cá / ga)', '가'),
  c('n', 2, 'ㄴ', 'n', 'n', '나'),
  c('d', 2, 'ㄷ', 'd/t', 'giữa "t" và "đ"', '다'),
  c('r', 2, 'ㄹ', 'r/l', 'đầu âm tiết gần "r" nhẹ, cuối âm tiết "l"', '라'),
  c('m', 2, 'ㅁ', 'm', 'm', '마'),
  c('b', 2, 'ㅂ', 'b/p', 'giữa "p" và "b"', '바'),
  c('s', 2, 'ㅅ', 's', 'x (trước ㅣ đọc gần "s" uốn nhẹ)', '사'),
  c('ng', 3, 'ㅇ', '– / ng', 'đầu khối: câm (아 = a); cuối khối: "ng"', '아'),
  c('j', 3, 'ㅈ', 'j', 'giữa "ch" và "gi"', '자'),
  c('ch', 3, 'ㅊ', 'ch', '"ch" bật hơi mạnh', '차'),
  c('k', 3, 'ㅋ', 'k', '"kh" bật hơi mạnh', '카'),
  c('t', 3, 'ㅌ', 't', '"th" bật hơi', '타'),
  c('p', 3, 'ㅍ', 'p', '"ph" — "p" bật hơi mạnh', '파'),
  c('h', 3, 'ㅎ', 'h', 'h', '하'),

  v('ae', 4, 'ㅐ', 'ae', 'e (miệng mở hơn ㅔ một chút)', '애'),
  v('yae', 4, 'ㅒ', 'yae', 'ye', '얘'),
  v('e', 4, 'ㅔ', 'e', 'ê / e', '에'),
  v('ye', 4, 'ㅖ', 'ye', 'yê', '예'),
  v('wa', 4, 'ㅘ', 'wa', 'oa', '와'),
  v('wae', 4, 'ㅙ', 'wae', 'oe', '왜'),
  v('oe', 5, 'ㅚ', 'oe', 'uê', '외'),
  v('wo', 5, 'ㅝ', 'wo', 'uơ', '워'),
  v('we', 5, 'ㅞ', 'we', 'uê', '웨'),
  v('wi', 5, 'ㅟ', 'wi', 'uy', '위'),
  v('ui', 5, 'ㅢ', 'ui', 'ưi', '의'),

  c('kk', 6, 'ㄲ', 'kk', '"c" đanh, căng (không bật hơi)', '까'),
  c('tt', 6, 'ㄸ', 'tt', '"t" đanh, căng', '따'),
  c('pp', 6, 'ㅃ', 'pp', '"p" đanh, căng', '빠'),
  c('ss', 6, 'ㅆ', 'ss', '"x" căng, rít hơn', '싸'),
  c('jj', 6, 'ㅉ', 'jj', '"ch" đanh, căng', '짜'),

  f('fk', '악', 'ak', 'cuối "k" (ㄱ ㅋ ㄲ): như "ác"', '악'),
  f('fn', '안', 'an', 'cuối "n" (ㄴ): như "an"', '안'),
  f('ft', '앋', 'at', 'cuối "t" (ㄷ ㅅ ㅈ ㅊ ㅌ ㅎ ㅆ): như "át"', '앋'),
  f('fl', '알', 'al', 'cuối "l" (ㄹ): lưỡi chạm lợi, như "al"', '알'),
  f('fm', '암', 'am', 'cuối "m" (ㅁ): như "am"', '암'),
  f('fp', '압', 'ap', 'cuối "p" (ㅂ ㅍ): như "áp"', '압'),
  f('fng', '앙', 'ang', 'cuối "ng" (ㅇ): như "ang"', '앙'),

  w('annyeong', '안녕하세요', 'annyeonghaseyo', 'xin chào', 'an-nhơng-ha-xê-yô'),
  w('gamsa', '감사합니다', 'gamsahamnida', 'cảm ơn', 'cam-xa-ham-ni-đa'),
  w('ne', '네', 'ne', 'vâng, dạ', 'nê'),
  w('aniyo', '아니요', 'aniyo', 'không', 'a-ni-yô'),
  w('hanguk', '한국', 'hanguk', 'Hàn Quốc', 'han-guk'),
  w('hakseng', '학생', 'haksaeng', 'học sinh (Hán–Hàn)', 'hắc-xeng'),
  w('junbi', '준비', 'junbi', 'chuẩn bị (Hán–Hàn)', 'chun-bi'),
  w('chingu', '친구', 'chingu', 'bạn bè', 'chin-gu'),
  w('mul', '물', 'mul', 'nước', 'mul'),
  w('saranghae', '사랑해요', 'saranghaeyo', 'yêu, thương', 'xa-rang-he-yô'),
];

export const itemById = new Map(ITEMS.map((i) => [i.id, i]));
export const lessonItems = (n: number) => ITEMS.filter((i) => i.lesson === n);

/* ── composing syllable blocks ── */
const LEAD = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const VOWEL = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const TAIL = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

export const isVowel = (j: string) => VOWEL.includes(j);
export const isConsonant = (j: string) => LEAD.includes(j);

/** One block from a lead consonant, a vowel and an optional final: ㄱ+ㅏ+ㄴ → 간. */
export function block(lead: string, vowel: string, tail = ''): string {
  const l = LEAD.indexOf(lead);
  const v = VOWEL.indexOf(vowel);
  const t = TAIL.indexOf(tail);
  if (l < 0 || v < 0 || t < 0) return lead + vowel + tail;
  return String.fromCharCode(0xac00 + (l * 21 + v) * 28 + t);
}

/** Letters typed one by one on the on-screen keyboard → syllable blocks (ㅎㅏㄴㄱㅜㄱ → 한국). */
export function compose(jamo: string[]): string {
  let out = '';
  let i = 0;
  while (i < jamo.length) {
    const a = jamo[i]!;
    const b = jamo[i + 1];
    if (isConsonant(a) && b && isVowel(b)) {
      const t = jamo[i + 2];
      const after = jamo[i + 3];
      if (t && TAIL.includes(t) && t !== '' && !(after && isVowel(after))) {
        out += block(a, b, t);
        i += 3;
      } else {
        out += block(a, b);
        i += 2;
      }
    } else {
      out += a;
      i += 1;
    }
  }
  return out;
}

/** Split blocks back into letters (for the on-screen keyboard's backspace and for checking). */
export function decompose(s: string): string[] {
  const out: string[] = [];
  for (const ch of s) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) {
      out.push(ch);
      continue;
    }
    out.push(LEAD[Math.floor(code / 588)]!, VOWEL[Math.floor((code % 588) / 28)]!);
    const t = TAIL[code % 28];
    if (t) out.push(t);
  }
  return out;
}

/**
 * A syllable to build in step 4, using the new letter with letters already learnt:
 * a consonant with a learnt vowel, a vowel after a learnt consonant (or the silent ㅇ), a final under 가/나/….
 */
export function practiceBlock(item: KoItem, learnt: KoItem[], seed: number): { text: string; parts: string[] } | null {
  const pick = <T,>(xs: T[], k: number) => xs[(seed * 7 + k * 13) % xs.length]!;
  const vowels = learnt.filter((i) => i.kind === 'vowel' && !'ㅘㅙㅚㅝㅞㅟㅢ'.includes(i.text)).map((i) => i.text);
  const cons = learnt.filter((i) => i.kind === 'consonant' && i.text !== 'ㅇ').map((i) => i.text);
  if (item.kind === 'consonant') {
    const vw = pick(vowels.length ? vowels : ['ㅏ'], 1);
    const lead = item.text;
    return { text: block(lead, vw), parts: [lead, vw] };
  }
  if (item.kind === 'vowel') {
    const lead = cons.length ? pick(cons, 2) : 'ㅇ';
    return { text: block(lead, item.text), parts: [lead, item.text] };
  }
  if (item.kind === 'final') {
    const tail = decompose(item.text)[2]!;
    const lead = pick(cons.length ? cons : ['ㄱ'], 3);
    const vw = pick(['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅣ'], 4);
    return { text: block(lead, vw, tail), parts: [lead, vw, tail] };
  }
  return null;
}
