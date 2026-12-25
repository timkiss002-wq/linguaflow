/**
 * content/zh/gap.txt → content/zh/gap.json ("Đục lỗ" on the Chinese site). Run: npx vite-node scripts/build-zh-gap.ts
 *
 * It refuses the file when a sentence breaks a rule: a word the learner has not learnt at that point, a gap that is not a
 * word of its own group of 100, a word practised less than twice, an answer missing from the box …
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { hsk4, isHan, lex, pinyinOf, placeOf, placeOfId } from './zh-lexicon';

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
let part = 0;
let upto = 0;
let n = 0;

for (const [i, raw] of fs.readFileSync('content/zh/gap.txt', 'utf8').split('\n').entries()) {
  const line = raw.trim();
  if (!line || line.startsWith('//')) continue;
  const head = /^# (\d) (\d+)$/.exec(line);
  if (head) {
    if (Number(head[1]) !== part) n = 0;
    [part, upto] = [Number(head[1]), Number(head[2])];
    continue;
  }
  const bad = (m: string) => errors.push(`dòng ${i + 1}: ${m} — ${line.split('|')[0]}`);
  const [zh = '', vi = '', rest = ''] = line.split('|').map((x) => x.trim());
  const more = rest.split(/\s+/).filter(Boolean);
  const gaps = [...zh.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!);
  const plain = zh.replace(/[[\]]/g, '');
  if (!vi) bad('thiếu bản dịch');
  if (gaps.length < 2 || gaps.length > 4) bad(`${gaps.length} ô trống`);
  if (more.length < 2) bad('thiếu từ nhiễu');
  if (sentences.has(plain)) bad('câu bị lặp');
  sentences.add(plain);
  const box = [...gaps, ...more];
  if (new Set(box).size !== box.length) bad('khung từ có từ lặp');
  for (const g of gaps) {
    const at = placeOf.get(g);
    if (!at) bad(`${g} không có trong HSK4`);
    else if (Math.ceil(at / 100) !== part) bad(`${g} (${at}) không thuộc mảng ${part}`);
    gapCount.set(g, (gapCount.get(g) ?? 0) + 1);
  }
  for (const w of more) if (!placeOf.has(w)) bad(`từ nhiễu ${w} không có trong HSK4`);
  // the text between the gaps is read by itself (所有 + 的, not 所 + 有的)
  const between = zh.split(/\[[^\]]+\]/).map((t) => needOf(lex, t));
  const off = new Set(between.flatMap((s) => s.off));
  if (off.size) bad(`từ ngoài danh sách: ${[...off].join(' ')}`);
  const need = new Set([...between.flatMap((s) => s.need), ...box.flatMap((w) => lex.sheet.get(w) ?? [])]);
  for (const id of need) {
    const at = placeOfId.get(id);
    if (!at) bad(`cần từ HSK5–6: ${id}`);
    else if (at > upto) bad(`cần từ học sau (${at} > ${upto}): ${hsk4[at - 1]!.hz}`);
  }
  n += 1;
  items.push({ id: `g${part}-${String(n).padStart(3, '0')}`, zh, py: pinyinOf(wordsOf(zh)), vi, more, need: [...need].sort() });
}

const seldom = hsk4.filter((w) => (gapCount.get(w.hz) ?? 0) < 2).map((w) => `${placeOf.get(w.hz)} ${w.hz}`);
if (seldom.length) errors.push(`${seldom.length} từ được đục ít hơn hai lần: ${seldom.join(', ')}`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  fs.writeFileSync('content/zh/gap.json', `${JSON.stringify({ items }, null, 1)}\n`);
}
const perPart = [1, 2, 3, 4, 5, 6].map((p) => items.filter((it) => it.id[1] === String(p)).length);
console.log(`${items.length} câu (${perPart.join(' + ')}), ${[...gapCount.values()].reduce((a, b) => a + b, 0)} ô trống, ${gapCount.size}/600 từ`);
