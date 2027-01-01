/**
 * content/ko/scenes.txt → content/ko/scenes.json and content/de/scenes.txt → content/de/scenes.json (Hội thoại tình huống).
 * Run: npx vite-node scripts/build-scenes-ko-de.ts
 *
 * German lines may only use words taught up to the lesson of the conversation (the same rule as scripts/build-de-a1.ts, which writes
 * content/de/taught.json). Korean has too many endings for a check here; its words were checked when the lines were written.
 * New recordings: scripts/build-voices-ko-de.py.
 */
import fs from 'node:fs';

const PLACES = ['cafe', 'supermarket', 'park', 'home', 'class', 'clinic', 'friends', 'shop'];
const WHO = { ko: ['민수', '지수', '김 선생님'], de: ['Anna', 'Max', 'Frau Berg', 'Herr Berg'] };
const FIELD: Record<string, string> = { P: 'say', PV: 'sayVi', MV: 'vi', R: 'recast' };
type Turn = Record<string, string | string[][]>;
interface Scene { id: string; after: number; place: string; title: string; who: string; about: string; intro: string; turns: Turn[]; patterns: Record<string, string>[]; end: string; endVi: string }
const errors: string[] = [];

const koGrammar = new Map((JSON.parse(fs.readFileSync('content/ko/topik1.json', 'utf8')).lessons as { n: number; grammar: { pattern: string; explain: string }[] }[]).flatMap((l) => l.grammar.map((g, i) => [`${l.n}.${i + 1}`, g] as const)));
const taught = JSON.parse(fs.readFileSync('content/de/taught.json', 'utf8')) as Record<string, number>;
/** the first sentence of an explanation is enough in the summary */
const short = (s: string) => /^.*?[.!?](?= |$)/.exec(s)?.[0] ?? s;

for (const lang of ['ko', 'de'] as const) {
  const scenes: Scene[] = [];
  for (const [i, raw] of fs.readFileSync(`content/${lang}/scenes.txt`, 'utf8').split('\n').entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const bad = (m: string) => errors.push(`${lang} dòng ${i + 1}: ${m} — ${line}`);
    const at = line.indexOf(' ');
    const [tag, text] = [line.slice(0, at), line.slice(at + 1)];
    if (tag === '#') {
      const [id = '', n = '', place = '', title = '', who = '', about = '', intro = ''] = text.split(' | ');
      if (!intro || !PLACES.includes(place) || !WHO[lang].includes(who) || scenes.some((s) => s.id === id)) bad('đầu tình huống sai');
      if (Number(n) < (scenes.at(-1)?.after ?? 0)) bad('xếp theo thứ tự mở');
      scenes.push({ id, after: Number(n), place, title, who, about, intro, turns: [], patterns: [], end: '', endVi: '' });
      continue;
    }
    const scene = scenes.at(-1)!;
    const turn = scene.turns.at(-1)!;
    const check = (s: string) => {
      if (lang !== 'de') return;
      const off = (s.match(/[\p{L}-]+/gu) ?? []).map((t) => t.toLocaleLowerCase('de')).filter((t) => t !== 'ah' && t !== 'oh' && !(taught[t]! <= scene.after));
      if (off.length) bad(`từ chưa học: ${off.join(' ')}`);
    };
    if (tag === 'T') {
      const own = /^\* (.+?) \| (.+)$/.exec(text);
      const g = koGrammar.get(text);
      if (!own && (lang === 'de' || !g || Number(text.split('.')[0]) > scene.after)) bad('điểm ngữ pháp');
      scene.turns.push({ point: own ? `${scene.id}-${scene.turns.length + 1}` : text, name: own ? own[1]! : (g?.pattern ?? ''), rule: own ? own[2]! : short(g?.explain ?? '') });
    } else if (tag === 'M') {
      const m = /^(.*?)\[([^>\]]+)>([^\]]+)\](.*)$/.exec(text);
      if (!m) {
        bad('câu của bạn cần [đúng>sai]');
        continue;
      }
      check(`${m[1]}${m[2]}${m[4]}`);
      if (!/[.!?]$/.test(`${m[2]}${m[4]}`)) bad('thiếu dấu cuối câu');
      Object.assign(turn, { before: m[1], right: m[2], wrong: m[3], after: m[4] });
    } else if (tag === 'K') {
      turn.phrases = text.split(' ; ').map((k) => k.split(' = '));
      if (turn.phrases.some((k) => k.length !== 2)) bad('cụm từ cần “cụm = nghĩa”');
    } else if (tag === 'E') {
      [scene.end, scene.endVi] = text.split(' | ') as [string, string];
      check(scene.end);
    } else if (tag === 'S') {
      const [form = '', use = '', said = '', more = ''] = text.split(' | ');
      if (!more) bad('cấu trúc cần: cấu trúc | khi nào dùng | câu trong đoạn | ví dụ khác');
      if (!scene.turns.some((t) => `${t.before as string}${t.right as string}${t.after as string}`.includes(said))) bad('câu này không có trong lời của bạn');
      check(more);
      scene.patterns.push({ form, use, said, more });
    } else if (FIELD[tag]) {
      turn[FIELD[tag]!] = text;
      if (tag === 'P' || tag === 'R') check(text);
    } else bad('không hiểu dòng này');
  }
  for (const s of scenes) {
    for (const t of s.turns) for (const k of ['say', 'sayVi', 'right', 'vi', 'recast', 'phrases']) if (!t[k]) errors.push(`${lang} ${s.id} · ${t.point as string}: thiếu ${k}`);
    if (s.turns.length !== 5 || s.patterns.length !== 3 || !s.endVi) errors.push(`${lang} ${s.id}: cần 5 lượt (có ${s.turns.length}), 3 cấu trúc và câu kết`);
    if (new Set(s.turns.map((t) => t.point)).size < s.turns.length) errors.push(`${lang} ${s.id}: một điểm ngữ pháp dùng hai lần`);
  }
  if (!errors.length) fs.writeFileSync(`content/${lang}/scenes.json`, `${JSON.stringify({ $comment: `Ghi từ content/${lang}/scenes.txt bằng scripts/build-scenes-ko-de.ts, đừng sửa tay.`, scenes }, null, 1)}\n`);
  console.log(`${lang}: ${scenes.length} tình huống, ${scenes.flatMap((s) => s.turns).length} lượt nói`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
