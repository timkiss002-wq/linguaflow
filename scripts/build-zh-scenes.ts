/**
 * content/zh/scenes.txt → content/zh/scenes.json (Hội thoại tiếng Trung). Run: npx vite-node scripts/build-zh-scenes.ts
 *
 * It refuses the file when a line uses a word that is neither known nor on the road, or when a part is missing. `need` of a
 * conversation: the words of the road in it; it opens when they have all been learnt. New recordings: scripts/build-voices.py.
 */
import fs from 'node:fs';
import { needOf, segment } from '../src/lib/hsk/need';
import { isHan, lex, pinyinOf, placeOfId, wordAt } from './zh-lexicon';

const NAMES: Record<string, string> = { 小林: 'Xiǎo Lín', 小美: 'Xiǎo Měi', 小明: 'Xiǎo Míng', 大卫: 'Dà Wèi', 王老师: 'Wáng lǎo shī', 李大夫: 'Lǐ dài fu' };
/** names, sounds of surprise and the one set phrase that needs no lesson */
const FREE = /小林|小美|小明|大卫|王老师|李大夫|好久不见|哇|哎/g;
const PLACES = ['cafe', 'supermarket', 'park', 'home', 'class', 'clinic', 'friends', 'shop'];
/** what the word-by-word reading gets wrong */
const FIX: [RegExp, string][] = [[/diǎn ér/g, 'diǎnr'], [/yī huìr/g, 'yí huìr'], [/yī (?=zháo|shuāng)/g, 'yì '], [/^bù liǎo,/gi, 'bù le,'], [/jiào"/g, 'jiào "'], [/hé nèi/g, 'Hé nèi'], [/kàn kàn/g, 'kàn kan'], [/shì shì(?=[\s.?!,]|$)/g, 'shì shi'], [/wèn wèn/g, 'wèn wen'], [/shàng hǎi/g, 'Shàng hǎi']];
const split = (zh: string) => (zh.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) ?? []).flatMap((r) => (isHan(r) ? r.split(/(小林|小美|小明|大卫|王老师|李大夫)/).flatMap((x) => (!x ? [] : x in NAMES ? [x] : segment(lex, x))) : [r]));
/** Pinyin of the whole line, cut where the gap is: the same reading with and without it. */
const pinyin = (zh: string) => {
  let out = pinyinOf(split(zh));
  for (const [hz, py] of Object.entries(NAMES)) if (zh.includes(hz)) out = out.replace(new RegExp(pinyinOf([hz]), 'gi'), py);
  for (const [a, b] of FIX) out = out.replace(a, b);
  return out.trim().replace(/(^|[.?!]"? +)(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
};

const points = new Map((JSON.parse(fs.readFileSync('content/zh/grammar.json', 'utf8')).points as { id: string; title: string; pattern: string }[]).map((p) => [p.id, p]));
const errors: string[] = [];
type Turn = Record<string, unknown> & { point: string; before: string; right: string; after: string };
interface Scene { id: string; place: string; title: string; who: string; about: string; intro: string; turns: Turn[]; patterns: Record<string, string>[]; end: string; endVi: string; endPy: string; need: string[] }
const scenes: Scene[] = [];
const needs = new Map<Scene, Set<string>>();
const FIELD: Record<string, string> = { P: 'say', PV: 'sayVi', MV: 'vi', R: 'recast' };

for (const [i, raw] of fs.readFileSync('content/zh/scenes.txt', 'utf8').split('\n').entries()) {
  const line = raw.trim();
  if (!line || line.startsWith('//')) continue;
  const bad = (m: string) => errors.push(`dòng ${i + 1}: ${m} — ${line}`);
  const at = line.indexOf(' ');
  const [tag, text] = [line.slice(0, at), line.slice(at + 1)];
  if (tag === '#') {
    const [id = '', place = '', title = '', who = '', about = '', intro = ''] = text.split(' | ');
    if (!intro || !PLACES.includes(place) || !(who in NAMES) || scenes.some((s) => s.id === id)) bad('đầu tình huống sai');
    scenes.push({ id, place, title, who, about, intro, turns: [], patterns: [], end: '', endVi: '', endPy: '', need: [] });
    needs.set(scenes.at(-1)!, new Set());
    continue;
  }
  const scene = scenes.at(-1)!;
  const turn = scene.turns.at(-1)!;
  const check = (zh: string) => {
    const { need, off } = needOf(lex, zh.replace(FREE, '，'));
    if (off.length) bad(`từ ngoài danh sách: ${off.join(' ')}`);
    need.forEach((n) => needs.get(scene)!.add(n));
  };
  if (tag === 'T') {
    if (text.startsWith('* ')) {
      const [name = '', rule = ''] = text.slice(2).split(' | ');
      if (!rule) bad('điểm riêng cần tên | công thức');
      scene.turns.push({ point: `${scene.id}-${scene.turns.length + 1}`, name, rule } as unknown as Turn);
    } else {
      if (!points.has(text)) bad('không có điểm ngữ pháp này');
      scene.turns.push({ point: text, name: points.get(text)?.title, rule: points.get(text)?.pattern } as unknown as Turn);
    }
  } else if (tag === 'M') {
    const m = /^(.*?)\[([^>\]]+)>([^\]]+)\](.*)$/.exec(text);
    if (!m) {
      bad('câu của bạn cần [đúng>sai]');
      continue;
    }
    const full = `${m[1]}${m[2]}${m[4]}`;
    if (!/[。？！]$/.test(full)) bad('thiếu dấu cuối câu');
    check(full);
    Object.assign(turn, { before: m[1], right: m[2], wrong: m[3], after: m[4], py: pinyin(full) });
  } else if (tag === 'K') {
    turn.phrases = text.split(' ; ').map((k) => k.split(' = '));
    if ((turn.phrases as string[][]).some((k) => k.length !== 2)) bad('cụm từ cần “cụm = nghĩa”');
  } else if (tag === 'E') {
    [scene.end, scene.endVi] = text.split(' | ') as [string, string];
    check(scene.end);
    scene.endPy = pinyin(scene.end);
  } else if (tag === 'S') {
    const [form = '', why = '', said = '', more = ''] = text.split(' | ');
    if (!more) bad('cấu trúc cần: cấu trúc | khi nào dùng | câu trong đoạn | ví dụ khác');
    if (!scene.turns.some((t) => `${t.before}${t.right}${t.after}`.includes(said))) bad('câu này không có trong lời của bạn');
    check(more);
    scene.patterns.push({ form, use: why, said, more, saidPy: pinyin(said), morePy: pinyin(more) });
  } else if (FIELD[tag]) {
    turn[FIELD[tag]!] = text;
    if (tag === 'P' || tag === 'R') {
      check(text);
      turn[tag === 'P' ? 'sayPy' : 'recastPy'] = pinyin(text);
    }
  } else bad('không hiểu dòng này');
}
for (const s of scenes) {
  for (const t of s.turns) for (const k of ['say', 'sayVi', 'right', 'vi', 'recast', 'phrases']) if (!t[k]) errors.push(`${s.id} · ${t.point}: thiếu ${k}`);
  if (new Set(s.turns.map((t) => t.point)).size < s.turns.length) errors.push(`${s.id}: một điểm ngữ pháp dùng hai lần`);
  if (s.turns.length < 5 || s.patterns.length < 3 || !s.endVi) errors.push(`${s.id}: cần ít nhất 5 lượt, 3 cấu trúc và câu kết`);
  s.need = [...needs.get(s)!].sort((a, b) => placeOfId.get(a)! - placeOfId.get(b)!);
}
const opens = (s: Scene) => Math.max(0, ...s.need.map((n) => placeOfId.get(n)!));
console.log(scenes.map((s) => `${s.id} @${opens(s)}: ${s.need.map((n) => `${wordAt(placeOfId.get(n)!).hz}${placeOfId.get(n)}`).join(' ')}`).join('\n'));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  const $comment = 'Ghi từ content/zh/scenes.txt bằng scripts/build-zh-scenes.ts, đừng sửa tay.';
  // in the order in which they open
  scenes.sort((a, b) => opens(a) - opens(b));
  fs.writeFileSync('content/zh/scenes.json', `${JSON.stringify({ $comment, scenes }, null, 1)}\n`);
  const turns = scenes.flatMap((s) => s.turns);
  console.log(`${scenes.length} tình huống, ${turns.length} lượt nói, ${new Set(turns.map((t) => t.point)).size} điểm ngữ pháp`);
}
