/**
 * content/zh/choice.txt → content/zh/choice.json (the "In context" step of the Chinese typing practice).
 * Run: npx vite-node scripts/build-zh-choice.ts
 *
 * One reading passage per word, in the sheet's order. It refuses the file when a passage or one of its choices uses a word
 * the learner has not reached (HSK 1–3 and the words up to the group of that word are allowed).
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { hsk4, isHan, lex, pinyinOf, placeOfId } from './zh-lexicon';

/** The first 100 words are one group, then 20 at a time. */
const groupEnd = (place: number) => (place <= 100 ? 100 : Math.ceil(place / 20) * 20);
const split = (zh: string) => (zh.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) ?? []).flatMap((r) => (isHan(r) ? segment(lex, r) : [r]));

const errors: string[] = [];
const items: Record<string, { zh: string; py: string; vi: string; more: string[]; why: string }> = {};
let place = 0;
for (const [i, raw] of fs.readFileSync('content/zh/choice.txt', 'utf8').split('\n').entries()) {
  const line = raw.trim();
  if (!line || line.startsWith('//')) continue;
  place += 1;
  const word = hsk4[place - 1]!;
  const bad = (m: string) => errors.push(`dòng ${i + 1} (${place} ${word.hz}): ${m}`);
  const [zh = '', vi = '', rest = '', why = '', extra] = line.split('|').map((x) => x.trim());
  if (extra !== undefined || !why || !vi) bad('thiếu hoặc thừa cột');
  const more = rest.split(/\s+/).filter(Boolean);
  const gaps = [...zh.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!);
  if (gaps.length !== 1 || gaps[0] !== word.hz) bad(`ô trống là ${gaps.join(' ')}`);
  const [before = '', after = ''] = zh.split(/\[[^\]]+\]/);
  if (more.length !== 3 || new Set([word.hz, ...more]).size !== 4) bad('cần đúng 3 từ nhiễu khác nhau');
  if ((before + after).includes(word.hz) && word.hz.length > 1) bad('đáp án còn nằm ở chỗ khác trong đoạn');
  for (const text of [before, after, ...more]) {
    const { need, off } = needOf(lex, text);
    if (off.length) bad(`từ ngoài danh sách: ${off.join(' ')}`);
    for (const id of need) {
      const at = placeOfId.get(id);
      if (!at || at > groupEnd(place)) bad(`từ chưa học: ${at ? `${hsk4[at - 1]!.hz} (${at})` : id}`);
    }
  }
  items[word.hz] = { zh, py: pinyinOf([...split(before), word.hz, ...split(after)]), vi, more, why };
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else fs.writeFileSync('content/zh/choice.json', `${JSON.stringify({ $comment: 'Ghi từ content/zh/choice.txt bằng scripts/build-zh-choice.ts, đừng sửa tay.', items }, null, 1)}\n`);
console.log(`${place} đoạn, ${errors.length} lỗi`);
