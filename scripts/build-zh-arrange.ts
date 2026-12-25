/**
 * content/zh/arrange.txt → content/zh/grammar.json ("Ngữ pháp · Sắp xếp câu"). Run: npx vite-node scripts/build-zh-arrange.ts
 *
 * It refuses the file when a sentence uses a word outside HSK 1–3 and the learner's HSK4 list, when another correct order is
 * not made of the same pieces, or when a sentence is written twice. Add new sentences at the end of a point: the place in
 * the point is the sentence's id, which the learner's progress refers to.
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { hsk4, isHan, lex, pinyinOf, placeOfId } from './zh-lexicon';

const han = (s: string) => s.replace(/[\s\p{P}]/gu, '');
/** what the word-by-word reading gets wrong */
const FIX: Record<string, string> = { 'kàn kàn': 'kàn kan', 'wèn wèn': 'wèn wen', 'shàng hǎi': 'Shàng hǎi', 'chuān zhuó': 'chuān zhe', 'yuè cháng': 'yuè zhǎng' };
const pinyin = (zh: string) => pinyinOf((zh.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) ?? []).flatMap((r) => (isHan(r) ? segment(lex, r) : [r]))).replace(/kàn kàn|wèn wèn|shàng hǎi|chuān zhuó|yuè cháng/g, (x) => FIX[x]!);

/** Can the text be laid with these pieces, each used once? */
function spells(text: string, parts: string[]): boolean {
  if (!parts.length) return !text;
  return parts.some((p, i) => text.startsWith(p) && spells(text.slice(p.length), parts.filter((_, j) => j !== i)));
}

const errors: string[] = [];
const seen = new Set<string>();
interface Sentence { id: string; zh: string; py: string; vi: string; parts: string[]; alt?: string[]; need?: string[] }
interface Example { zh: string; py: string; vi: string; need?: string[] }
interface Point { id: string; title: string; pattern: string; explain: string; note: string; examples: Example[]; sentences: Sentence[] }
const points: Point[] = [];

for (const [i, raw] of fs.readFileSync('content/zh/arrange.txt', 'utf8').split('\n').entries()) {
  const line = raw.trim();
  if (!line || line.startsWith('//')) continue;
  const bad = (m: string) => errors.push(`dòng ${i + 1}: ${m} — ${line.split('|')[0]}`);
  const cells = line.replace(/^[#!=] /, '').split('|').map((x) => x.trim());
  if (line.startsWith('# ')) {
    const [id = '', title = '', pattern = '', explain = ''] = cells;
    if (!explain || points.some((p) => p.id === id)) bad('đầu mục thiếu hoặc trùng');
    points.push({ id, title, pattern, explain, note: '', examples: [], sentences: [] });
    continue;
  }
  const p = points.at(-1)!;
  if (line.startsWith('! ')) {
    p.note = cells.join('|');
    continue;
  }
  const [text = '', vi = '', other = ''] = cells;
  const zh = text.replaceAll('/', '');
  if (!vi) bad('thiếu nghĩa');
  if (!/[。？！]$/.test(zh)) bad('thiếu dấu cuối câu');
  if (seen.has(han(zh))) bad('câu lặp');
  seen.add(han(zh));
  const { need, off } = needOf(lex, zh);
  if (off.length) bad(`từ ngoài danh sách: ${off.join(' ')}`);
  for (const id of need) if (!placeOfId.has(id)) bad(`cần từ HSK5–6: ${[...lex.sheet].find(([, v]) => v === id)?.[0]}`);
  const base = { zh, py: pinyin(zh), vi, ...(need.length ? { need } : {}) };
  if (line.startsWith('= ')) {
    p.examples.push(base);
    continue;
  }
  const parts = text.replace(/[。？！]$/, '').split('/');
  if (parts.length < 4 || parts.length > 6) bad(`${parts.length} mảnh`);
  const alt = other.split(';').map((x) => x.trim()).filter(Boolean);
  for (const a of alt) if (!spells(han(a), parts.map(han)) || han(a) === han(zh)) bad(`thứ tự khác không ghép được: ${a}`);
  p.sentences.push({ id: `${p.id}-${p.sentences.length + 1}`, ...base, parts, ...(alt.length ? { alt } : {}) });
}
for (const p of points) if (!p.note || p.examples.length < 2 || p.sentences.length < 6) errors.push(`${p.id}: cần lưu ý, 2 ví dụ và ít nhất 6 câu (có ${p.sentences.length})`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  const $comment = 'Ghi từ content/zh/arrange.txt bằng scripts/build-zh-arrange.ts, đừng sửa tay.';
  fs.writeFileSync('content/zh/grammar.json', `${JSON.stringify({ $comment, points }, null, 1)}\n`);
}
const all = points.flatMap((p) => p.sentences);
const place = (s: Sentence) => Math.max(0, ...(s.need ?? []).map((id) => placeOfId.get(id) ?? 9999));
console.log(`${points.length} điểm, ${all.length} câu, mở theo số từ HSK4 đã học:`, [0, 100, 200, 300, 400, 500, hsk4.length].map((n) => `${n}: ${all.filter((s) => place(s) <= n).length} câu / ${points.filter((p) => p.sentences.filter((s) => place(s) <= n).length >= 3).length} điểm`).join(' · '));
