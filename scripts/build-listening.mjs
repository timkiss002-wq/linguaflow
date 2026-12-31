// content/daily/listening.txt → listening.json (run after editing the text): node scripts/build-listening.mjs
// The rules of how the test asks its questions are at the top of listening.txt; what a script can check of them is checked here.
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/daily/', import.meta.url);
const TRAPS = ['change', 'all', 'past', 'other', 'not', 'number', 'words', 'spell'];
/** the kinds of question each part of the test uses */
const KINDS = { 1: ['form', 'notes'], 2: ['choice', 'match', 'map'], 3: ['choice', 'match', 'notes'], 4: ['notes'] };
const LETTERS = 'ABCDEFGHI';
const lessons = [];
let at = 0;
const fail = (why) => {
  throw new Error(`listening.txt, dòng ${at}: ${why}`);
};
const list = (x) => x.split(' ; ');
const starred = (options) => ({ options: options.map((o) => o.replace(/^\*/, '')), right: options.flatMap((o, i) => (o.startsWith('*') ? [i] : [])) });

readFileSync(new URL('listening.txt', dir), 'utf8')
  .split('\n')
  .forEach((raw, i) => {
    const line = raw.trim();
    at = i + 1;
    if (!line || line.startsWith('//')) return;
    const lesson = lessons.at(-1);
    const half = lesson?.halves.at(-1);
    const seg = half?.segments.at(-1);
    const rest = line.slice(line.indexOf(' ') + 1);
    if (line.startsWith('# ')) {
      const [id, part, title, intro, introEn, cast] = rest.split(' | ');
      if (!cast) fail('bài thiếu thông tin');
      lessons.push({ id, part: Number(part), title, intro, introEn, cast: Object.fromEntries(cast.split(', ').map((c) => c.split('='))), halves: [] });
    } else if (line.startsWith('== ')) {
      const [kind, a, b] = rest.split(' | ');
      if (!KINDS[lesson.part].includes(kind)) fail(`Part ${lesson.part} không có dạng ${kind}`);
      const paper = { kind, rows: [] };
      if (kind === 'notes' || kind === 'form') Object.assign(paper, { title: a, limit: b });
      if (kind === 'match') Object.assign(paper, { title: a, options: [], reuse: b === 'reuse' });
      if (kind === 'map') Object.assign(paper, { map: a, title: b });
      lesson.halves.push({ paper, segments: [] });
    } else if (line.startsWith('h ')) half.paper.rows.push({ head: rest });
    else if (line.startsWith('- ')) half.paper.rows.push({ text: rest });
    else if (line.startsWith('O ')) half.paper.options.push(rest);
    else if (line === '@') {
      half.paper.rows.push({ q: half.segments.length });
      half.segments.push({ lines: [] });
    } else if (line.startsWith('G ')) {
      const m = /^(.*?)\[([^\]]+)\](.*)$/.exec(rest);
      if (!m) fail('câu điền cần [đáp án]');
      seg.q = { kind: 'gap', before: m[1], after: m[3], accept: m[2].split('/') };
    } else if (/^C!? /.test(line)) {
      const [ask, ...options] = rest.split(' | ');
      const s = starred(options);
      if (options.length !== 3 || s.right.length !== 1) fail('câu chọn cần 3 đáp án, một cái có dấu *');
      seg.q = { kind: 'choice', ask, options: s.options, right: s.right[0], fixed: line.startsWith('C!') };
    } else if (line.startsWith('D ')) {
      const [ask, ...options] = rest.split(' | ');
      const s = starred(options);
      if (options.length !== 5 || s.right.length !== 2) fail('câu chọn hai cần 5 đáp án, hai cái có dấu *');
      seg.q = { kind: 'two', ask, ...s };
    } else if (line.startsWith('M ')) {
      const [item, letter] = rest.split(' > ');
      seg.q = { kind: 'pick', item, right: LETTERS.indexOf(letter) };
      if (seg.q.right < 0) fail('không hiểu chữ cái');
    } else if (line.startsWith('A ')) seg.keys = list(rest);
    else if (line.startsWith('W ')) seg.why = rest;
    else if (line.startsWith('P ')) seg.pairs = list(rest).map((p) => p.split(' = '));
    else if (line.startsWith('T ')) {
      const [kind, words] = rest.split(' | ');
      if (!TRAPS.includes(kind)) fail(`không có loại bẫy ${kind}`);
      seg.trap = { kind, words: list(words) };
    } else if (line.startsWith('V ')) seg.words = list(rest).map((w) => w.split(' = '));
    else {
      const m = /^(\w+): (.+)$/.exec(line);
      if (!m || !lesson.cast[m[1]]) fail('không hiểu dòng này');
      seg.lines.push({ who: m[1], text: m[2] });
    }
  });

/* ---------- what the test always does ---------- */
const problems = [];
const words = (x) => x.toLowerCase().split(/[^a-z0-9£%]+/).filter(Boolean);
for (const l of lessons) {
  const here = (h, s) => `${l.id}, nửa ${l.halves.indexOf(h) + 1}, đoạn ${h.segments.indexOf(s) + 1}`;
  if (l.halves.length !== 2) problems.push(`${l.id}: cần 2 nửa`);
  for (const h of l.halves) {
    const { paper } = h;
    const marks = h.segments.reduce((n, s) => n + (s.q?.kind === 'two' ? 2 : 1), 0);
    if (marks !== 5) problems.push(`${l.id}: mỗi nửa cần 5 câu hỏi, đang có ${marks}`);
    const picks = h.segments.filter((s) => s.q?.kind === 'pick').map((s) => s.q.right);
    if (paper.kind === 'map' || (paper.kind === 'match' && !paper.reuse)) if (new Set(picks).size !== picks.length) problems.push(`${l.id}: một chữ cái dùng hai lần`);
    if (paper.kind === 'match' && (paper.reuse ? paper.options.length !== 3 || new Set(picks).size !== 3 : paper.options.length !== 7)) problems.push(`${l.id}: số lựa chọn nối chưa đúng`);
    for (const s of h.segments) {
      const where = here(h, s);
      for (const k of ['q', 'keys', 'why', 'trap', 'words']) if (!s[k]) problems.push(`${where}: thiếu ${k}`);
      if (!s.q || !s.keys || !s.trap) continue;
      const heard = (x) => s.lines.some((t) => t.text.includes(x));
      const { q } = s;
      const kind = { gap: ['notes', 'form'], choice: ['choice'], two: ['choice'], pick: ['match', 'map'] }[q.kind];
      if (!kind.includes(paper.kind)) problems.push(`${where}: câu ${q.kind} không hợp với ${paper.kind}`);
      const asked =
        q.kind === 'gap' ? q.before + q.after : q.kind === 'choice' ? `${q.ask} ${q.options[q.right]}` : q.kind === 'two' ? `${q.ask} ${q.right.map((r) => q.options[r]).join(' ')}` : `${q.item} ${paper.options?.[q.right] ?? ''}`;
      for (const k of s.keys) if (!heard(k)) problems.push(`${where}: không có trong lời thoại: ${k}`);
      for (const w of s.trap.words) if (!heard(w)) problems.push(`${where}: bẫy không có trong lời thoại: ${w}`);
      for (const [a, b] of s.pairs ?? []) {
        if (!b) problems.push(`${where}: cặp từ thiếu một vế`);
        else if (!asked.includes(a)) problems.push(`${where}: "${a}" không có trong đề`);
        else if (!heard(b)) problems.push(`${where}: "${b}" không có trong băng`);
      }
      const name = q.kind === 'gap' && /^[A-Z]/.test(q.accept[0]) && s.trap.kind !== 'other';
      if (!s.pairs && paper.kind !== 'map' && !name) problems.push(`${where}: chưa có chỗ diễn đạt lại`);
      if (q.kind === 'gap') {
        const said = s.lines.map((t) => t.text).join(' ').toLowerCase();
        if (!q.accept.some((a) => words(said).join(' ').includes(words(a).join(' ')))) problems.push(`${where}: băng không nói "${q.accept[0]}"`);
        if (/\s/.test(q.accept[0]) || (paper.limit === 'ONE WORD ONLY' && /\d/.test(q.accept.join('')))) problems.push(`${where}: "${q.accept[0]}" vượt giới hạn từ`);
        // an answer must not stand anywhere else on the sheet
        const sheet = paper.rows.flatMap((r) => (r.q === undefined ? [r.head ?? r.text] : [h.segments[r.q].q.before, h.segments[r.q].q.after]));
        if (words([paper.title, ...sheet].join(' ')).some((w) => q.accept.map((a) => a.toLowerCase()).includes(w))) problems.push(`${where}: đáp án "${q.accept[0]}" nằm sẵn trên tờ đề`);
      }
    }
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

// the right answer comes as often at A, B and C; options with an order of their own (C!) keep it
let turn = 0;
for (const { q } of lessons.flatMap((l) => l.halves).flatMap((h) => h.segments))
  if (q.kind === 'choice') {
    if (!q.fixed) {
      const answer = q.options[q.right];
      const others = q.options.filter((o) => o !== answer);
      q.right = [1, 2, 0, 1, 0, 2, 0, 2, 1][turn++ % 9];
      q.options = [...others.slice(0, q.right), answer, ...others.slice(q.right)];
    }
    delete q.fixed;
  }
writeFileSync(new URL('listening.json', dir), `${JSON.stringify({ lessons }, null, 1)}\n`);
const all = lessons.flatMap((l) => l.halves).flatMap((h) => h.segments);
const count = (f) => Object.entries(Object.groupBy(all, f)).map(([k, v]) => `${k} ${v.length}`).join(', ');
console.log(`${lessons.length} bài, ${all.length} đoạn. Dạng: ${count((s) => s.q.kind)}. Bẫy: ${count((s) => s.trap.kind)}. A/B/C: ${[0, 1, 2].map((n) => all.filter((s) => s.q.kind === 'choice' && s.q.right === n).length).join('/')}`);
for (const l of lessons) console.log(l.id.padEnd(13), String(l.halves.flatMap((h) => h.segments).flatMap((s) => s.lines).reduce((n, t) => n + t.text.split(' ').length, 0)).padStart(4), 'từ', l.halves.map((h) => h.paper.kind).join(' + '));
