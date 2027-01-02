/**
 * content/roadmap/vocab-examples.txt → example sentences for the English words that had none.
 *   - "plan" and "fix" go into vocab.json (the words of the path),
 *   - all of them go into notebook-examples.json, which the notebook uses for saved words without a sentence.
 * Run: node scripts/build-vocab-examples.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/roadmap/', import.meta.url);
const key = (t) => t.trim().toLowerCase();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const contains = (s, t) => new RegExp(`(^|[^\\p{L}\\p{N}])${escape(t).replace(/\s+/g, '\\s+')}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(s);

const sections = { plan: new Map(), fix: new Map(), notebook: new Map() };
const errors = [];
let section = null;
readFileSync(new URL('vocab-examples.txt', dir), 'utf8').split(/\r?\n/).forEach((raw, i) => {
  const line = raw.trim();
  const head = /^## (\w+)/.exec(line);
  if (head) section = sections[head[1]];
  if (!line || line.startsWith('#')) return;
  const m = /^(~?)(.+?) = (.+)$/.exec(line);
  if (!m || !section) return errors.push(`dòng ${i + 1}: không đọc được`);
  const [, loose, term, sentence] = m;
  if (section.has(key(term))) errors.push(`dòng ${i + 1}: trùng từ "${term}"`);
  if (!loose && !contains(sentence, term)) errors.push(`dòng ${i + 1}: câu không chứa "${term}"`);
  if (!/^[A-Z].*[.!?]$/.test(sentence)) errors.push(`dòng ${i + 1}: thiếu chữ hoa đầu câu hoặc dấu cuối câu`);
  section.set(key(term), sentence);
});

const vocab = JSON.parse(readFileSync(new URL('vocab.json', dir), 'utf8'));
const used = new Set();
vocab.words = vocab.words.map((w) => {
  const ex = sections.plan.get(key(w.t)) ?? sections.fix.get(key(w.t));
  if (!ex) {
    if (!w.ex) errors.push(`vocab.json: "${w.t}" chưa có ví dụ`);
    return w;
  }
  used.add(key(w.t));
  const { known, src, ...rest } = w;
  delete rest.ex;
  return { ...rest, ex, known, src };
});
for (const t of [...sections.plan.keys(), ...sections.fix.keys()]) if (!used.has(t)) errors.push(`"${t}" không có trong vocab.json`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
// one word per line, as the file was, so a change shows only its own lines
const { words, ...meta } = vocab;
writeFileSync(new URL('vocab.json', dir), `${JSON.stringify(meta).slice(0, -1)},"words":[${words.map((w) => JSON.stringify(w)).join(',\n')}]}`);
// a word saved by hand may be meant in another sense than in the path: its own sentence wins
const all = Object.fromEntries([...sections.plan, ...sections.fix, ...sections.notebook]);
writeFileSync(new URL('notebook-examples.json', dir), JSON.stringify(all, null, 1) + '\n');
console.log(`${used.size} từ của lộ trình, ${Object.keys(all).length} từ cho Sổ từ.`);
