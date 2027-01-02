// content/grammar/structures.txt → structures.json (run after editing the text): node scripts/build-grammar.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/grammar/', import.meta.url);
const fail = (n, why) => {
  throw new Error(`structures.txt, dòng ${n}: ${why}`);
};
const groups = [];
let st;
let point;

/** The order of the options is mixed once, here, and stays the same for everybody. */
function mix(options, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => {
    h = Math.imul(h ^ (h >>> 13), 1540483477) + 1;
    return (h >>> 0) / 2 ** 32;
  };
  next();
  const a = [...options];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

readFileSync(new URL('structures.txt', dir), 'utf8')
  .split('\n')
  .forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || line.startsWith('//')) return;
    const at = line.indexOf(' ');
    const tag = line.slice(0, at);
    const f = line.slice(at + 1).split(' | ');
    if (tag === '=') groups.push({ id: f[0], name: f[1], structures: [] });
    else if (tag === '#') {
      const [id, name, en, uses, title, url] = f;
      if (!url?.startsWith('https://zim.vn/')) fail(n, 'cấu trúc cần: mã | tên | tên tiếng Anh | dùng ở đâu | tên bài ZIM | link');
      st = { id, name, en, uses: uses.split(', '), source: { title, url }, formulas: [], examples: [], mistakes: [], points: [], quiz: [], rewrite: [] };
      groups.at(-1).structures.push(st);
    } else if (tag === 'F') st.formulas.push(f.join(' | '));
    else if (tag === 'X') {
      if (f.length !== 3) fail(n, 'ví dụ cần: câu | nghĩa | dùng ở đâu');
      st.examples.push({ en: f[0], vi: f[1], use: f[2] });
    } else if (tag === 'L') {
      if (f.length !== 3) fail(n, 'lỗi cần: câu sai | câu đúng | vì sao');
      st.mistakes.push({ wrong: f[0], right: f[1], why: f[2] });
    } else if (tag === '##') {
      if (f.length !== 3) fail(n, 'điểm ngữ pháp cần: mã | tên | quy tắc');
      point = { id: `${st.id}/${f[0]}`, name: f[1], rule: f[2], cards: [], errors: [] };
      st.points.push(point);
    } else if (tag === 'C') {
      const [main, ...also] = line.slice(2).split(' || ');
      const [vi, en, wrong] = main.split(' | ');
      const m = /^(.*?)\[([^\]]+)\](.*)$/.exec(en ?? '');
      if (!m || !wrong) fail(n, 'thẻ câu cần: tiếng Việt | câu [phần cần học] | lựa chọn sai');
      point.cards.push({ vi, before: m[1], answer: m[2], after: m[3], wrong, ...(also.length ? { also } : {}) });
    } else if (tag === 'E') {
      const m = /^(.*?)\[([^>\]]+)>([^\]]+)\](.*)$/.exec(line.slice(2));
      if (!m) fail(n, 'câu bắt lỗi cần [sai>đúng]');
      point.errors.push({ before: m[1], wrong: m[2], right: m[3].split('/'), after: m[4] });
    } else if (tag === 'Q') {
      if (f.length !== 6) fail(n, 'trắc nghiệm cần: câu hỏi | đúng | sai | sai | sai | vì sao');
      const [q, right, a, b, c, w] = f;
      if (new Set([right, a, b, c]).size !== 4) fail(n, 'bốn lựa chọn phải khác nhau');
      const o = mix([right, a, b, c], `${st.id}${q}`);
      st.quiz.push({ q, o, a: o.indexOf(right), w });
    } else if (tag === 'R') {
      if (f.length !== 4) fail(n, 'viết lại câu cần: câu gốc | yêu cầu | câu viết lại | vì sao');
      const ask = /^([>=]) (.+)$/.exec(f[1]);
      if (!ask) fail(n, 'yêu cầu cần bắt đầu bằng > (chữ mở đầu) hoặc = (từ phải dùng)');
      const en = f[2].split(' || ');
      if (ask[1] === '>' && !en.every((x) => x.startsWith(ask[2]))) fail(n, `mọi đáp án phải mở đầu bằng “${ask[2]}”`);
      st.rewrite.push({ q: f[0], ...(ask[1] === '>' ? { start: ask[2] } : { use: ask[2] }), en, w: f[3] });
    } else fail(n, 'không hiểu dòng này');
  });

const all = groups.flatMap((g) => g.structures);
for (const s of all) {
  for (const k of ['formulas', 'examples', 'mistakes', 'quiz', 'rewrite']) if (s[k].length < 3) throw new Error(`${s.id}: thiếu ${k}`);
  for (const p of s.points) if (p.cards.length !== 3 || p.errors.length !== 3) throw new Error(`${p.id}: cần 3 thẻ câu và 3 câu bắt lỗi`);
}
writeFileSync(new URL('structures.json', dir), `${JSON.stringify({ groups }, null, 1)}\n`);
const count = (k) => all.reduce((n, s) => n + s[k].length, 0);
console.log(`${all.length} cấu trúc, ${count('points')} điểm ngữ pháp, ${count('quiz')} câu trắc nghiệm, ${count('rewrite')} câu viết lại`);
