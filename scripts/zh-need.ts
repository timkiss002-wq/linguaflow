/** Writes `need` / `off` on every grammar sentence of content/zh/grammar.json. Run: npx vite-node scripts/zh-need.ts */
import fs from 'node:fs';
import { makeLexicon, needOf } from '../src/lib/hsk/need';

const read = (p: string) => JSON.parse(fs.readFileSync(`content/${p}`, 'utf8'));
const files = [4, 5, 6].map((l) => read(`zh/hsk${l}.json`));
const lex = makeLexicon(read('hsk-words.json').words, files.flatMap((f) => f.words));

type Sentence = { zh: string; need?: string[]; off?: true };
const tag = (e: Sentence) => {
  const { need, off } = needOf(lex, e.zh);
  delete e.need;
  delete e.off;
  if (off.length) e.off = true;
  else if (need.length) e.need = need;
};

const g = read('zh/grammar.json');
for (const p of g.points) p.sentences.forEach(tag);
fs.writeFileSync('content/zh/grammar.json', `${JSON.stringify(g, null, 1)}\n`);
