// content/daily/listening.txt → listening.json (run after editing the text): node scripts/build-listening.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/daily/', import.meta.url);
const parts = [];
const fail = (n, why) => {
  throw new Error(`listening.txt, dòng ${n}: ${why}`);
};
readFileSync(new URL('listening.txt', dir), 'utf8')
  .split('\n')
  .forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || line.startsWith('//')) return;
    const part = parts.at(-1);
    const seg = part?.halves.at(-1).at(-1);
    if (line.startsWith('# ')) {
      const [id, no, title, intro, cast] = line.slice(2).split(' | ');
      if (!cast) fail(n, 'bài thiếu thông tin');
      parts.push({ id, part: Number(no), title, intro, cast: Object.fromEntries(cast.split(', ').map((c) => c.split('='))), halves: [[]] });
    } else if (line === '==') part.halves.push([]);
    else if (line === '@') part.halves.at(-1).push({ lines: [] });
    else if (line.startsWith('G ')) {
      const m = /^(.*?)\[([^\]]+)\](.*)$/.exec(line.slice(2));
      if (!m) fail(n, 'câu điền cần [đáp án]');
      const accept = m[2].split('/');
      seg.q = { kind: 'gap', before: m[1], after: m[3], accept };
      const heard = seg.lines.map((l) => l.text).join(' ').toLowerCase();
      if (!accept.some((a) => heard.includes(a.toLowerCase()))) fail(n, `đáp án "${accept[0]}" không có trong lời thoại`);
    } else if (line.startsWith('C ')) {
      const [ask, ...options] = line.slice(2).split(' | ');
      const right = options.findIndex((o) => o.startsWith('*'));
      if (options.length !== 3 || right < 0) fail(n, 'câu chọn cần 3 đáp án, một cái có dấu *');
      seg.q = { kind: 'choice', ask, options: options.map((o) => o.replace(/^\*/, '')), right };
    } else if (line.startsWith('A ')) {
      seg.key = line.slice(2);
      if (!seg.lines.some((l) => l.text.includes(seg.key))) fail(n, `không tìm thấy trong lời thoại: ${seg.key}`);
    } else if (line.startsWith('W ')) seg.why = line.slice(2);
    else if (line.startsWith('V ')) seg.words = line.slice(2).split(' ; ').map((w) => w.split(' = '));
    else {
      const m = /^(\w+): (.+)$/.exec(line);
      if (!m || !part.cast[m[1]]) fail(n, 'không hiểu dòng này');
      seg.lines.push({ who: m[1], text: m[2] });
    }
  });
for (const p of parts) {
  if (p.halves.length !== 2 || p.halves.some((h) => h.length !== 5)) throw new Error(`${p.id}: cần 2 nửa, mỗi nửa 5 đoạn`);
  for (const s of p.halves.flat()) for (const k of ['q', 'key', 'why', 'words']) if (!s[k]) throw new Error(`${p.id}: thiếu ${k} ở đoạn "${s.lines[0].text}"`);
}
// the right answer comes as often at A, B and C; options with an order of their own (times, months) keep it
let turn = 0;
for (const { q } of parts.flatMap((p) => p.halves.flat()))
  if (q.kind === 'choice' && !/o'clock|^in (March|April|May)$|^(in|after) (the first|one)/.test(q.options[0])) {
    const answer = q.options[q.right];
    const others = q.options.filter((o) => o !== answer);
    q.right = [2, 0, 1, 1, 2, 0, 1, 2][turn++ % 8];
    q.options = [...others.slice(0, q.right), answer, ...others.slice(q.right)];
  }
writeFileSync(new URL('listening.json', dir), `${JSON.stringify({ parts }, null, 1)}\n`);
const all = parts.flatMap((p) => p.halves.flat());
const pos = [0, 0, 0];
for (const s of all) if (s.q.kind === 'choice') pos[s.q.right]++;
console.log(`${parts.length} bài, ${all.length} đoạn, đáp án A/B/C: ${pos.join('/')}`);
