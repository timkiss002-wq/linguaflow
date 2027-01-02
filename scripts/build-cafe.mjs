// content/daily/cafe.txt → cafe.json (run after editing the text): node scripts/build-cafe.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/daily/', import.meta.url);
const structures = JSON.parse(readFileSync(new URL('../grammar/structures.json', dir), 'utf8')).groups.flatMap((g) => g.structures.map((s) => s.id));
const WHO = ['mia', 'ben', 'rose', 'leo', 'anna', 'sam'];
const fail = (n, why) => {
  throw new Error(`cafe.txt, dòng ${n}: ${why}`);
};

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

const byTopic = new Map();
let topic;
let q;
readFileSync(new URL('cafe.txt', dir), 'utf8')
  .split('\n')
  .forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || line.startsWith('//')) return;
    const at = line.indexOf(' ');
    const tag = line.slice(0, at);
    const rest = line.slice(at + 1).trim();
    const f = rest.split(' | ');
    if (tag === '#') {
      if (!structures.includes(rest)) fail(n, `không có cấu trúc ${rest}`);
      topic = rest;
      byTopic.set(topic, []);
    } else if (tag === '@') {
      if (!WHO.includes(rest)) fail(n, `không có người tên ${rest}`);
      const list = byTopic.get(topic);
      q = { id: `${topic}-${list.length + 1}`, topic, who: rest, wrong: [], line: n };
      list.push(q);
    } else if (tag === 'S') {
      if ((rest.match(/\{[^}]+\}/g) ?? []).length !== 1) fail(n, 'câu cần đúng một chỗ trống {…}');
      if (!/\[[^\]]+\]/.test(rest)) fail(n, 'câu cần ít nhất một dấu hiệu […]');
      q.s = rest;
      q.right = /\{([^}]+)\}/.exec(rest)[1];
    } else if (tag === 'V') q.vi = rest;
    else if (tag === 'K') q.key = rest;
    else if (tag === '=') q.why = rest;
    else if (tag === 'x') {
      if (f.length !== 2) fail(n, 'lựa chọn sai cần: lựa chọn | vì sao sai');
      q.wrong.push(f);
    } else if (tag === 'F') q.form = rest;
    else if (tag === 'M') {
      if (f.length !== 2) fail(n, 'câu tương tự cần: câu | nghĩa');
      q.more = f;
    } else fail(n, 'không hiểu dòng này');
  });

for (const id of structures) if (!byTopic.get(id)?.length) throw new Error(`cafe.txt: cấu trúc ${id} chưa có câu nào`);

// One structure after another, then round again: the same one comes back after about three weeks.
const rounds = Math.max(...[...byTopic.values()].map((l) => l.length));
const order = [];
for (let r = 0; r < rounds; r++) for (const id of structures) if (byTopic.get(id)[r]) order.push(byTopic.get(id)[r]);
// somebody else speaks every day
for (let i = 1; i < order.length; i++) {
  if (order[i].who !== order[i - 1].who) continue;
  const ok = (j) => j < order.length && order[j].who !== order[i - 1].who && order[j].who !== order[i + 1]?.who && order[i].who !== order[j - 1]?.who && order[i].who !== order[j + 1]?.who;
  const j = [...order.keys()].find((k) => k > i + 1 && ok(k));
  if (j) [order[i], order[j]] = [order[j], order[i]];
}

const questions = order.map(({ line, wrong, right, ...x }) => {
  for (const k of ['s', 'vi', 'key', 'why', 'form', 'more']) if (!x[k]) fail(line, `câu ${x.id} thiếu ${k}`);
  if (right === 'để trống') fail(line, `câu ${x.id}: “để trống” chỉ dùng làm lựa chọn sai`);
  if (wrong.length !== 2) fail(line, `câu ${x.id} cần đúng hai lựa chọn sai`);
  const o = mix([right, ...wrong.map((w) => w[0])], x.id + x.s);
  if (new Set(o).size !== 3) fail(line, `câu ${x.id}: ba lựa chọn phải khác nhau`);
  return { ...x, o, a: o.indexOf(right), no: Object.fromEntries(wrong) };
});
writeFileSync(new URL('cafe.json', dir), `${JSON.stringify({ questions }, null, 1)}\n`);
const count = (k) => JSON.stringify(Object.fromEntries([...new Set(questions.map(k))].sort().map((v) => [v, questions.filter((x) => k(x) === v).length])));
console.log(`${questions.length} câu · người nói ${count((x) => x.who)} · vị trí đáp án ${count((x) => x.a)}`);
