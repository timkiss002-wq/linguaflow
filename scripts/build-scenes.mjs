// content/daily/scenes.txt → scenes.json (run after editing the text): node scripts/build-scenes.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/daily/', import.meta.url);
const points = new Set(JSON.parse(readFileSync(new URL('../grammar/structures.json', dir), 'utf8')).groups.flatMap((g) => g.structures.flatMap((s) => s.points.map((p) => p.id))));
const scenes = [];
const fail = (n, why) => {
  throw new Error(`scenes.txt, dòng ${n}: ${why}`);
};
const FIELD = { P: 'say', PV: 'sayVi', MV: 'vi', R: 'recast' };
readFileSync(new URL('scenes.txt', dir), 'utf8')
  .split('\n')
  .forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || line.startsWith('//')) return;
    const at = line.indexOf(' ');
    const [tag, text] = [line.slice(0, at), line.slice(at + 1)];
    const scene = scenes.at(-1);
    const turn = scene?.turns.at(-1);
    if (tag === '#') {
      const [id, place, title, who, voice, intro] = text.split(' | ');
      if (!intro) fail(n, 'tình huống thiếu thông tin');
      scenes.push({ id, place, title, who, voice, intro, turns: [], patterns: [], end: '', endVi: '' });
    } else if (tag === 'T') {
      if (!points.has(text)) fail(n, `không có điểm ngữ pháp ${text}`);
      scene.turns.push({ point: text });
    } else if (tag === 'M') {
      const m = /^(.*?)\[([^>\]]+)>([^\]]+)\](.*)$/.exec(text);
      if (!m) fail(n, 'câu của bạn cần [đúng>sai]');
      Object.assign(turn, { before: m[1], right: m[2], wrong: m[3], after: m[4] });
    } else if (tag === 'K') turn.phrases = text.split(' ; ').map((k) => k.split(' = '));
    else if (tag === 'E') [scene.end, scene.endVi] = text.split(' | ');
    else if (tag === 'S') {
      const [form, use, said, more] = text.split(' | ');
      if (!more) fail(n, 'cấu trúc cần: cấu trúc | khi nào dùng | câu trong đoạn | ví dụ khác');
      if (!scene.turns.some((t) => `${t.before}${t.right}${t.after}`.includes(said.replace(/\.$/, '')))) fail(n, `câu này không có trong đoạn hội thoại: ${said}`);
      scene.patterns.push({ form, use, said, more });
    } else if (FIELD[tag]) turn[FIELD[tag]] = text;
    else fail(n, 'không hiểu dòng này');
  });
for (const s of scenes)
  for (const t of s.turns) for (const k of ['say', 'sayVi', 'right', 'vi', 'recast', 'phrases']) if (!t[k]) throw new Error(`${s.id} · ${t.point}: thiếu ${k}`);
writeFileSync(new URL('scenes.json', dir), `${JSON.stringify({ scenes }, null, 1)}\n`);
console.log(`${scenes.length} tình huống, ${scenes.flatMap((s) => s.turns).length} lượt nói, ${new Set(scenes.flatMap((s) => s.turns.map((t) => t.point))).size}/${points.size} điểm ngữ pháp`);
