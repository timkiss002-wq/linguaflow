// content/daily/grammar-ways.txt → grammar-ways.json (run after editing the text): node scripts/build-grammar-ways.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../content/daily/', import.meta.url);
const fail = (n, why) => {
  throw new Error(`grammar-ways.txt, dòng ${n}: ${why}`);
};
const topics = [];
let point;
readFileSync(new URL('grammar-ways.txt', dir), 'utf8')
  .split('\n')
  .forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    if (!line || line.startsWith('//')) return;
    if (line.startsWith('## ')) {
      const [id, name, rule] = line.slice(3).split(' | ');
      if (!rule) fail(n, 'điểm ngữ pháp cần: mã | tên | quy tắc');
      point = { id: `${topics.at(-1).topic}/${id}`, name, rule, cards: [], errors: [], chat: [] };
      topics.at(-1).points.push(point);
    } else if (line.startsWith('# ')) topics.push({ topic: line.slice(2), points: [] });
    else if (line.startsWith('C ')) {
      const [main, ...also] = line.slice(2).split(' || ');
      const [vi, en, wrong] = main.split(' | ');
      const m = /^(.*?)\[([^\]]+)\](.*)$/.exec(en ?? '');
      if (!m || !wrong) fail(n, 'thẻ câu cần: tiếng Việt | câu [phần cần học] | lựa chọn sai');
      point.cards.push({ vi, before: m[1], answer: m[2], after: m[3], wrong, ...(also.length ? { also } : {}) });
    } else if (line.startsWith('E ')) {
      const m = /^(.*?)\[([^>\]]+)>([^\]]+)\](.*)$/.exec(line.slice(2));
      if (!m) fail(n, 'câu bắt lỗi cần [sai>đúng]');
      point.errors.push({ before: m[1], wrong: m[2], right: m[3].split('/'), after: m[4] });
    } else if (line.startsWith('D ')) {
      const [say, right, wrong] = line.slice(2).split(' | ');
      if (!wrong) fail(n, 'hội thoại cần: câu Linh nói | đúng | sai');
      point.chat.push({ say, right, wrong });
    } else fail(n, 'không hiểu dòng này');
  });
writeFileSync(new URL('grammar-ways.json', dir), `${JSON.stringify({ topics }, null, 1)}\n`);
console.log(`${topics.length} chương, ${topics.flatMap((t) => t.points).length} điểm ngữ pháp`);
