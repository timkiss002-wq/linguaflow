/** The learner's road and the pinyin of written sentences, for the scripts that build the Chinese exercises. */
import fs from 'node:fs';
import { pinyin } from 'pinyin-pro';
import { makeLexicon, type WordLists } from '../src/lib/hsk/need';
import { makeBook, type ExtraFile, type LevelFile } from '../src/lib/hsk/words';

const read = (p: string) => JSON.parse(fs.readFileSync(`content/${p}`, 'utf8'));
const general = read('hsk-words.json').words as WordLists['general'];
export const book = makeBook([3, 4, 5, 6].map((l) => read(`zh/hsk${l}.json`)) as LevelFile[], read('zh/extra.json') as ExtraFile);
export const lex = makeLexicon({ general, syllabus: read('zh/syllabus.json'), base: read('zh/base.json'), road: book.all });
/** 1-based place on the road */
export const placeOfId = new Map(book.all.map((w, i) => [w.id, i + 1]));
export const wordAt = (place: number) => book.all[place - 1]!;
/** words that may stand in a box: known ones and those of the road */
export const usable = (w: string) => lex.basic.has(w) || lex.road.has(w);

export const isHan = (s: string) => /\p{Script=Han}/u.test(s);
/* ---- pinyin: read by the machine, corrected with the word list and, for one-character words, by their use ---- */
const listed = new Map<string, string[]>();
for (const [w, py] of [...general.map((g) => [g[0], String(g[1])] as const), ...[...book.glosses].map(([w, g]) => [w, g.py] as const)])
  if (py.split(' ').length === w.length) listed.set(w, [...(listed.get(w) ?? []), py.toLowerCase()]);
const FIXED = { 便宜: 'pián yi', 东西: 'dōng xi', 大夫: 'dài fu', 一下儿: 'yí xiàr', 一点儿: 'yì diǎnr', 有点儿: 'yǒu diǎnr', 都会: 'dōu huì', 谁: 'shéi', 孙子: 'sūn zi', 妻子: 'qī zi', 记住: 'jì zhù', 好处: 'hǎo chù', 重点: 'zhòng diǎn', 睡不着: 'shuì bu zháo' };
const NAMES = { 中国: 'Zhōng guó', 北京: 'Běi jīng', 长城: 'Cháng chéng', 长江: 'Cháng jiāng', 亚洲: 'Yà zhōu', 汉语: 'Hàn yǔ', 英语: 'Yīng yǔ', 春节: 'Chūn jié' };
/** 一 and 不 change their tone before other syllables: not a different reading. */
const base = (x: string) => (/^y[īíì]$/.test(x) ? 'yī' : /^b[ùúu]$/.test(x) ? 'bù' : x);
const sameReading = (a: string, b: string) => a.split(' ').map(base).join(' ') === b.split(' ').map(base).join(' ');
/** 得 after these is "must" (děi), after a verb or an adjective it is the particle (de) */
const MUST = /(^|[，；还都也就又我你您他她们]|估计|作业|听力)$/;
const COUNTED = /(?<!周|星期)[一二两三四五六七八九十几百半那这哪每各多]$/;
/** 还 as a verb, "to give back": 还书, 把钱还给你, 应该还 */
const giveBack = (before: string, after: string) => {
  const clause = before.split(/[，。！？：；]/).at(-1)!;
  return /^[书钱]/.test(after) || (/^给/.test(after) && /[把钱书]/.test(clause)) || (/^([，。！？]|也可以|$)/.test(after) && /(应该|来|去|要|没|不|再)$/.test(before));
};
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
    else if (w === '得') py = /^(第|了|到|奖)/.test(after) && !/[跑走拿吃看听做]$/.test(before) ? 'dé' : MUST.test(before) ? 'děi' : 'de';
    else if (w === '了') py = before.endsWith('不') || /[跑走拿吃看听做]得$/.test(before) ? 'liǎo' : 'le';
    else if (w === '地') py = 'de';
    else if (w === '只') py = COUNTED.test(before) && !/^[有是能要好会想]/.test(after) ? 'zhī' : 'zhǐ';
    else if (w === '种') py = COUNTED.test(before) ? 'zhǒng' : 'zhòng';
    else if (w === '还') py = giveBack(before, after) ? 'huán' : 'hái';
    else if (w === '看') py = 'kàn';
    else if (w === '教') py = 'jiāo';
    else if (w === '大') py = 'dà';
    else if (w === '着') py = before.endsWith('睡不') ? 'zháo' : 'zhe';
    else if (w === '长') py = after.startsWith('得') ? 'zhǎng' : 'cháng';
    else if (w === '倒') py = /^(茶|进|了一杯)/.test(after) ? 'dào' : 'dǎo';
    else if (w === '炸') py = 'zhá';
    else if (w === '划') py = /^[着船]/.test(after) ? 'huá' : py;
    else if (w === '扇') py = after.startsWith('扇') ? 'shān' : py;
    else if (w === '为') py = /[评升分视称]$/.test(before) ? 'wéi' : py;
    else if (w.length > 1 && listed.has(w) && !listed.get(w)!.some((r) => sameReading(r, py))) py = listed.get(w)![0]!.replace(/ r$/, 'r');
    out += `${i && !/[\s"]$/.test(out) ? ' ' : ''}${py}`;
  });
  return out.trim();
}
