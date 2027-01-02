/**
 * content/zh/choice.txt (HSK3–4), choice5.txt (HSK5) and choice-old.txt (words learnt before HSK 3.0 that are not on the road) →
 * content/zh/choice.json: the reading questions of the Chinese site (step 2 of "Ôn tập" and "In context" of the typing practice).
 * Run: npx vite-node scripts/build-zh-choice.ts
 *
 * One question per word. It refuses the files when a passage, a question or an answer uses a word the learner has not reached:
 * for a word of the road, the known words, the words before it on the road and the word itself.
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { book, isHan, lex, pinyinOf, placeOfId, wordAt } from './zh-lexicon';

const HSK4_END = book.all.filter((w) => w.id < 'h5').length;
const FILES = ['choice.txt', 'choice5.txt', 'choice-old.txt'];
const split = (zh: string) => (zh.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) ?? []).flatMap((r) => (isHan(r) ? segment(lex, r) : [r]));

const errors: string[] = [];
const items: Record<string, { zh: string; py: string; vi: string; ask: string; right: string; wrong: string[]; why: string }> = {};
for (const file of FILES) {
  let last = 0;
  for (const [i, raw] of fs.readFileSync(`content/zh/${file}`, 'utf8').split('\n').entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const [zh = '', vi = '', ask = '', right = '', a = '', b = '', why = '', extra] = line.split('|').map((x) => x.trim());
    const marked = [...zh.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!);
    const hz = marked[0] ?? '';
    const bad = (m: string) => errors.push(`${file} dòng ${i + 1} (${hz}): ${m}`);
    if (extra !== undefined || !why || !vi) bad('thiếu hoặc thừa cột');
    if (marked.length !== 1) bad(`từ được đánh dấu là ${marked.join(' ')}`);
    if (items[hz]) bad('đã có câu cho từ này');
    if (!/[：？]$/.test(ask)) bad('câu hỏi phải kết thúc bằng ： hoặc ？');
    if (new Set([right, a, b]).size !== 3) bad('cần 3 đáp án khác nhau');
    // a word of the road: only what is learnt before it; any other word was learnt with the old list
    const id = book.idOf.get(hz) ?? '';
    // (some of those are on the road again since HSK6 was added; they keep the question they had)
    const place = id < 'h6' ? placeOfId.get(id) : undefined;
    if ((file === 'choice-old.txt') === Boolean(place)) bad('nằm nhầm file');
    if (place && place <= last) bad('sai thứ tự của lộ trình');
    last = place ?? last;
    const upto = place ? place - 1 : HSK4_END;
    const [before = '', after = ''] = zh.split(/\[[^\]]+\]/);
    for (const text of [before, after, ask, right, a, b]) {
      const { need, off } = needOf(lex, text);
      if (off.length) bad(`từ ngoài danh sách: ${off.join(' ')} — ${text}`);
      for (const id of need) {
        const at = placeOfId.get(id)!;
        if (at > upto && at !== place) bad(`từ chưa học: ${wordAt(at).hz} (${at}) — ${text}`);
      }
    }
    items[hz] = { zh, py: pinyinOf([...split(before), hz, ...split(after)]), vi, ask, right, wrong: [a, b], why };
  }
}
// HSK6 has no questions yet
const without = book.all.filter((w) => w.id < 'h6' && !items[w.hz]);
if (without.length) errors.push(`từ của lộ trình chưa có câu: ${without.map((w) => w.hz).join(' ')}`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else fs.writeFileSync('content/zh/choice.json', `${JSON.stringify({ $comment: `Ghi từ content/zh/${FILES.join(', ')} bằng scripts/build-zh-choice.ts, đừng sửa tay.`, items }, null, 1)}\n`);
console.log(`${Object.keys(items).length} câu, ${errors.length} lỗi`);
