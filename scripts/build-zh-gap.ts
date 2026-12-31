/**
 * content/zh/gap.txt → content/zh/gap.json ("Đục lỗ" on the Chinese site). Run: npx vite-node scripts/build-zh-gap.ts
 *
 * It refuses the file when a sentence breaks a rule: a word that is neither known nor on the road, fewer than two gaps, an answer
 * missing from the box, a sentence written twice … `need` = the words of the road in the sentence and its box, in order.
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { stageOf } from '../src/lib/hsk/gap';
import { book, isHan, lex, pinyinOf, usable } from './zh-lexicon';

/** The gaps give the word borders; the text between them is split into words. */
const wordsOf = (zh: string) =>
  zh
    .split(/(\[[^\]]+\])/)
    .filter(Boolean)
    .flatMap((p) => (p[0] === '[' ? [p.slice(1, -1)] : (p.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) ?? []).flatMap((r) => (isHan(r) ? segment(lex, r) : [r]))));

/* ---- the sentences ---- */
const errors: string[] = [];
const sentences = new Set<string>();
const gapCount = new Map<string, number>();
const items: { id: string; zh: string; py: string; vi: string; more: string[]; need: string[] }[] = [];
let block = '';
let n = 0;

for (const [i, raw] of fs.readFileSync('content/zh/gap.txt', 'utf8').split('\n').entries()) {
  const line = raw.trim();
  if (!line || line.startsWith('//')) continue;
  const head = /^# (\w+)$/.exec(line);
  if (head) {
    [block, n] = [head[1]!, 0];
    continue;
  }
  const bad = (m: string) => errors.push(`dòng ${i + 1}: ${m} — ${line.split('|')[0]}`);
  const [zh = '', vi = '', rest = ''] = line.split('|').map((x) => x.trim());
  const more = rest.split(/\s+/).filter(Boolean);
  const gaps = [...zh.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!);
  const plain = zh.replace(/[[\]]/g, '');
  if (!block) bad('câu nằm ngoài khối');
  if (!vi) bad('thiếu bản dịch');
  if (gaps.length < 2 || gaps.length > 4) bad(`${gaps.length} ô trống`);
  if (more.length < 2) bad('thiếu từ nhiễu');
  if (sentences.has(plain)) bad('câu bị lặp');
  sentences.add(plain);
  const box = [...gaps, ...more];
  if (new Set(box).size !== box.length) bad('khung từ có từ lặp');
  for (const w of box) if (!usable(w) || !book.glosses.has(w)) bad(`${w} không phải từ đã biết hay từ của lộ trình`);
  for (const g of gaps) gapCount.set(g, (gapCount.get(g) ?? 0) + 1);
  // the text between the gaps is read by itself (所有 + 的, not 所 + 有的)
  const between = zh.split(/\[[^\]]+\]/).map((t) => needOf(lex, t));
  const off = new Set(between.flatMap((s) => s.off));
  if (off.size) bad(`từ ngoài danh sách: ${[...off].join(' ')}`);
  const need = new Set([...between.flatMap((s) => s.need), ...box.flatMap((w) => (lex.basic.has(w) ? [] : (book.idOf.get(w) ?? [])))]);
  n += 1;
  items.push({ id: `g${block}-${String(n).padStart(3, '0')}`, zh, py: pinyinOf(wordsOf(zh)), vi, more, need: [...need].sort() });
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  fs.writeFileSync('content/zh/gap.json', `${JSON.stringify({ items }, null, 1)}\n`);
}
const perStage = [0, ...book.stages.map((s) => s.n)].map((k) => items.filter((it) => stageOf(it, book) === k).length);
const taught = book.all.filter((w) => w.id < 'h5');
console.log(`${items.length} câu, theo chặng: ${perStage.join(' + ')}; ${taught.filter((w) => gapCount.has(w.hz)).length}/${taught.length} từ HSK3–4 của lộ trình có ô trống`);
