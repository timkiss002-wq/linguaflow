/**
 * content/zh/choice.txt (HSK4) and choice5.txt (HSK5) → content/zh/choice.json: the reading questions of the Chinese site (step 2 of "Ôn tập" and
 * "In context" of the typing practice). Run: npx vite-node scripts/build-zh-choice.ts
 *
 * One question per word, in the sheet's order. It refuses the file when a passage, a question or an answer uses a word
 * the learner has not reached. Allowed: HSK 1–3 and the words up to the group of that word — HSK4: the first 100, then 20 at a
 * time; HSK5: all of HSK4, then 10 at a time.
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { hsk4, hsk5, isHan, lex, pinyinOf } from './zh-lexicon';

const LISTS = [
  { file: 'content/zh/choice.txt', words: hsk4, groupEnd: (n: number) => (n <= 100 ? 100 : Math.ceil(n / 20) * 20) },
  { file: 'content/zh/choice5.txt', words: hsk5, groupEnd: (n: number) => 600 + Math.ceil(n / 10) * 10 },
];
/** HSK4 then HSK5, in the order they are learnt */
const order = [...hsk4, ...hsk5];
const placeOfId = new Map(order.map((w, i) => [w.id, i + 1]));
const split = (zh: string) => (zh.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) ?? []).flatMap((r) => (isHan(r) ? segment(lex, r) : [r]));

const errors: string[] = [];
const items: Record<string, { zh: string; py: string; vi: string; ask: string; right: string; wrong: string[]; why: string }> = {};
for (const { file, words, groupEnd } of LISTS) {
  let place = 0;
  for (const [i, raw] of fs.readFileSync(file, 'utf8').split('\n').entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    place += 1;
    const word = words[place - 1]!;
    const bad = (m: string) => errors.push(`${file.slice(11)} dòng ${i + 1} (${place} ${word.hz}): ${m}`);
    const [zh = '', vi = '', ask = '', right = '', a = '', b = '', why = '', extra] = line.split('|').map((x) => x.trim());
    if (extra !== undefined || !why || !vi) bad('thiếu hoặc thừa cột');
    const marked = [...zh.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!);
    if (marked.length !== 1 || marked[0] !== word.hz) bad(`từ được đánh dấu là ${marked.join(' ')}`);
    if (!/[：？]$/.test(ask)) bad('câu hỏi phải kết thúc bằng ： hoặc ？');
    if (new Set([right, a, b]).size !== 3) bad('cần 3 đáp án khác nhau');
    const [before = '', after = ''] = zh.split(/\[[^\]]+\]/);
    for (const text of [before, after, ask, right, a, b]) {
      const { need, off } = needOf(lex, text);
      if (off.length) bad(`từ ngoài danh sách: ${off.join(' ')} — ${text}`);
      for (const id of need) {
        const at = placeOfId.get(id);
        if (!at || at > groupEnd(place)) bad(`từ chưa học: ${at ? `${order[at - 1]!.hz} (${at})` : id} — ${text}`);
      }
    }
    items[word.hz] = { zh, py: pinyinOf([...split(before), word.hz, ...split(after)]), vi, ask, right, wrong: [a, b], why };
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else fs.writeFileSync('content/zh/choice.json', `${JSON.stringify({ $comment: 'Ghi từ content/zh/choice.txt và choice5.txt bằng scripts/build-zh-choice.ts, đừng sửa tay.', items }, null, 1)}\n`);
console.log(`${Object.keys(items).length} câu, ${errors.length} lỗi`);
