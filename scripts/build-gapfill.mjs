// Builds content/daily/gapfill.json from content/daily/gapfill.txt (the gap-fill Writing & Speaking sentences).
// Usage: node scripts/build-gapfill.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const src = new URL('../content/daily/gapfill.txt', import.meta.url);
const out = new URL('../content/daily/gapfill.json', import.meta.url);
const TYPES = new Set(['c', 'v', 'f', 'g']);

const structures = [];
let cur;
readFileSync(src, 'utf8')
  .split(/\r?\n/)
  .forEach((raw, n) => {
    const line = raw.trim();
    const where = `gapfill.txt:${n + 1}`;
    if (!line || (line.startsWith('#') && !line.startsWith('##'))) return;
    if (line.startsWith('## ')) {
      const [id, name] = line.slice(3).split('|').map((s) => s.trim());
      cur = { id, name, formulas: [], notes: [], examples: [], items: [] };
      structures.push(cur);
      return;
    }
    if (!cur) throw new Error(`${where}: line before the first structure`);
    if (line.startsWith('@f ')) return void cur.formulas.push(line.slice(3).trim());
    if (line.startsWith('@n ')) return void cur.notes.push(line.slice(3).trim());
    if (line.startsWith('@e ')) return void cur.examples.push(line.slice(3).trim());
    const m = /^([WS]) \| (.+?) \| (.+)$/.exec(line);
    if (!m) throw new Error(`${where}: cannot read "${line}"`);
    const [, kind, vi, en] = m;
    const parts = [];
    let last = 0;
    for (const g of en.matchAll(/\{([a-z]):([^}]+)\}/g)) {
      if (!TYPES.has(g[1])) throw new Error(`${where}: unknown blank type ${g[1]}`);
      if (g.index > last) parts.push(en.slice(last, g.index));
      parts.push({ t: g[1], a: g[2].split('|').map((s) => s.trim()).filter(Boolean) });
      last = g.index + g[0].length;
    }
    if (last < en.length) parts.push(en.slice(last));
    if (/[{}]/.test(parts.filter((p) => typeof p === 'string').join(''))) throw new Error(`${where}: stray brace`);
    const blanks = parts.filter((p) => typeof p !== 'string').length;
    if (blanks < 2) throw new Error(`${where}: needs at least 2 blanks`);
    cur.items.push({ id: `${cur.id}-${cur.items.length + 1}`, kind, vi, parts });
  });

writeFileSync(out, `${JSON.stringify({ structures }, null, 1)}\n`);
console.log(structures.map((s) => `${s.id}: ${s.items.length}`).join(', '));
