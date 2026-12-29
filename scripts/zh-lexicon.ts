/** The learner's words and the pinyin of written sentences, for the scripts that build the Chinese exercises. */
import fs from 'node:fs';
import { pinyin } from 'pinyin-pro';
import { makeLexicon } from '../src/lib/hsk/need';

const read = (p: string) => JSON.parse(fs.readFileSync(`content/${p}`, 'utf8'));
const levels = [4, 5, 6].map((l) => read(`zh/hsk${l}.json`));
const general = read('hsk-words.json').words as [string, string, number | null, number | null][];
export const lex = makeLexicon(general, levels.flatMap((f) => f.words));
export const hsk4 = levels[0].words as { id: string; hz: string }[];
export const hsk5 = levels[1].words as { id: string; hz: string }[];
export const placeOf = new Map(hsk4.map((w, i) => [w.hz, i + 1]));
export const placeOfId = new Map(hsk4.map((w, i) => [w.id, i + 1]));

export const isHan = (s: string) => /\p{Script=Han}/u.test(s);
/* ---- pinyin: read by the machine, corrected with the word list and, for one-character words, by their use ---- */
const listed = new Map<string, string[]>();
for (const [w, py] of [...general.map((g) => [g[0], g[1]] as const), ...levels[0].words.map((w: { hz: string; py: string }) => [w.hz, w.py] as const)])
  if (py.split(' ').length === w.length) listed.set(w, [...(listed.get(w) ?? []), py.toLowerCase()]);
const FIXED = { 便宜: 'pián yi', 东西: 'dōng xi', 大夫: 'dài fu', 一下儿: 'yí xiàr', 一点儿: 'yì diǎnr', 有点儿: 'yǒu diǎnr', 都会: 'dōu huì', 谁: 'shéi', 孙子: 'sūn zi', 妻子: 'qī zi', 记住: 'jì zhù', 好处: 'hǎo chù', 重点: 'zhòng diǎn' };
const NAMES = { 中国: 'Zhōng guó', 北京: 'Běi jīng', 长城: 'Cháng chéng', 长江: 'Cháng jiāng', 亚洲: 'Yà zhōu', 汉语: 'Hàn yǔ', 英语: 'Yīng yǔ', 春节: 'Chūn jié' };
/** 一 and 不 change their tone before other syllables: not a different reading. */
const base = (x: string) => (/^y[īíì]$/.test(x) ? 'yī' : /^b[ùúu]$/.test(x) ? 'bù' : x);
const sameReading = (a: string, b: string) => a.split(' ').map(base).join(' ') === b.split(' ').map(base).join(' ');
const MUST = /(^|[，；还都也我你们]|估计)$/;
export function pinyinOf(words: string[]): string {
  const plain = words.join('');
  const auto = pinyin(plain, { type: 'array', toneType: 'symbol' });
  let at = 0;
  let out = '';
  words.forEach((w, i) => {
    const before = plain.slice(0, at);
    const after = plain.slice(at + w.length);
    let py = auto.slice(at, at + w.length).join(' ').toLowerCase();
    at += w.length;
    if (!isHan(w)) {
      out = out.trimEnd() + w.replace(/，/g, ', ').replace(/。/g, '.').replace(/？/g, '? ').replace(/！/g, '! ').replace(/：/g, ': ').replace(/；/g, '; ').replace(/、/g, ', ').replace(/[“”]/g, '"');
      return;
    }
    const known = { ...FIXED, ...NAMES }[w as keyof typeof FIXED];
    if (known) py = known;
    else if (w === '得') py = after.startsWith('第一名') ? 'dé' : MUST.test(before) ? 'děi' : 'de';
    else if (w === '地') py = 'de';
    else if (w === '只') py = /[那这]$/.test(before) ? 'zhī' : 'zhǐ';
    else if (w === '还') py = 'hái';
    else if (w === '教') py = 'jiāo';
    else if (w === '大') py = 'dà';
    else if (w === '着') py = before.endsWith('睡不') ? 'zháo' : 'zhe';
    else if (w === '长') py = after.startsWith('得') ? 'zhǎng' : 'cháng';
    else if (w === '倒') py = /^(茶|进)/.test(after) ? 'dào' : 'dǎo';
    else if (w.length > 1 && listed.has(w) && !listed.get(w)!.some((r) => sameReading(r, py))) py = listed.get(w)![0]!.replace(/ r$/, 'r');
    out += `${i && !/[\s"]$/.test(out) ? ' ' : ''}${py}`;
  });
  return out.trim();
}
