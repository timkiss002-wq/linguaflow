/**
 * content/de/a1-*.txt → content/de/a1.json: the 30 lessons of the German site (/de).
 * Run: npx vite-node scripts/build-de-a1.ts
 *
 * It refuses the files when a German sentence uses a word that no lesson up to that one has taught.
 *
 *   @ n | title | tiếng Việt | emoji | place        a lesson
 *   w word[, plural] | nghĩa | emoji | example | nghĩa | other forms     a word (nouns with their article)
 *   + word = nghĩa ; other forms                    a small word that comes with the grammar
 *   g pattern | explanation                         e sentence | nghĩa
 *   q sentence with ___ | *right / wrong / wrong | nghĩa | vì sao
 *   f sentence with [wrong>right] | nghĩa | vì sao
 *   d who | line | nghĩa                            D the learner's line | nghĩa | wrong reply | wrong reply
 *   c question about the dialogue | right | wrong | wrong
 */
import fs from 'node:fs';
import type { DeLesson } from '../src/lib/de/course';

const NAMES = 'anna lan minh max tom paul bello berg berlin hanoi münchen hamburg mama pizza'.split(' ');
const norm = (s: string) => s.toLocaleLowerCase('de');
const tokens = (s: string) => (s.match(/[\p{L}-]+/gu) ?? []).map(norm);

const known = new Set(NAMES);
const errors: string[] = [];
const lessons: DeLesson[] = [];
const uses: { n: number; text: string }[][] = [];
const files = fs.readdirSync('content/de').filter((f) => /^a1-\d+\.txt$/.test(f)).sort();
const seen = new Map<string, number>();

const teach: Set<string>[] = [];
let L: DeLesson | undefined;
for (const file of files)
  for (const [i, raw] of fs.readFileSync(`content/de/${file}`, 'utf8').split('\n').entries()) {
    const line = raw.trim();
    if (!line) continue;
    const kind = line[0]!;
    const c = line.slice(2).split('|').map((x) => x.trim());
    const bad = (m: string) => errors.push(`${file}:${i + 1} ${m} — ${line}`);
    const need = (n: number) => (c.length < n || c.slice(0, n).some((x) => !x)) && bad(`cần ${n} cột`);
    if (kind === '@') {
      need(5);
      L = { n: Number(c[0]), title: c[1]!, vi: c[2]!, emoji: c[3]!, place: c[4]! as DeLesson['place'], words: [], small: [], pattern: '', explain: '', examples: [], quiz: [], mistakes: [], talk: [], check: { q: '', options: [] } };
      if (L.n !== lessons.length + 1) bad('sai số bài');
      lessons.push(L);
      uses.push([]);
      teach.push(new Set());
      continue;
    }
    if (!L) throw new Error('chưa có bài');
    const say = (...t: string[]) => t.forEach((text) => uses.at(-1)!.push({ n: i + 1, text }));
    const give = (s: string) => tokens(s).forEach((t) => teach.at(-1)!.add(t));
    if (kind === 'w') {
      need(5);
      const [head, plural] = c[0]!.split(',').map((x) => x.trim());
      const art = /^(der|die|das) (.+)$/.exec(head!);
      const de = head!;
      if (seen.has(de)) bad(`trùng từ bài ${seen.get(de)}`);
      seen.set(de, L.n);
      give(`${art ? art[2] : de} ${plural ?? ''} ${c[5] ?? ''}`);
      L.words.push({ id: `de-${String(L.n).padStart(2, '0')}-${L.words.length + 1}`, de, ...(art ? { art: art[1] as 'der' } : {}), ...(plural ? { plural } : {}), vi: c[1]!, pic: c[2]!, ex: c[3]!, exVi: c[4]! });
      say(c[3]!);
      const stem = norm(art ? art[2]! : de).slice(0, 4);
      if (!norm(c[3]!).includes(stem.slice(0, 3)) && !tokens(`${plural ?? ''} ${c[5] ?? ''}`).some((t) => tokens(c[3]!).includes(t))) bad('câu ví dụ không có từ này');
    } else if (kind === '+') {
      const [a, forms] = line.slice(2).split(' ; ');
      const [de, vi] = a!.split(' = ').map((x) => x.trim());
      if (!vi) bad('thiếu nghĩa');
      give(`${de} ${forms ?? ''}`);
      L.small.push({ de: de!, vi: vi! });
    } else if (kind === 'g') [L.pattern, L.explain] = [c[0]!, c.slice(1).join(' | ')];
    else if (kind === 'e') {
      need(2);
      L.examples.push({ de: c[0]!, vi: c[1]! });
      say(c[0]!);
    } else if (kind === 'q') {
      need(4);
      const o = c[1]!.split(' / ');
      const right = o.filter((x) => x.startsWith('*')).map((x) => x.slice(1));
      if (right.length !== 1 || new Set(o).size !== 3 || !c[0]!.includes('___')) bad('đáp án');
      L.quiz.push({ q: c[0]!, options: [right[0]!, ...o.filter((x) => !x.startsWith('*'))], vi: c[2]!, why: c[3]! });
      say(c[0]!.replace('___', right[0]!));
    } else if (kind === 'f') {
      need(3);
      const m = /^(.*)\[(.+)>(.+)\](.*)$/.exec(c[0]!);
      if (!m) bad('câu sai');
      else {
        L.mistakes.push({ before: m[1]!, wrong: m[2]!, right: m[3]!, after: m[4]!, vi: c[1]!, why: c[2]! });
        say(m[1]! + m[3]! + m[4]!);
      }
    } else if (kind === 'd') {
      need(3);
      L.talk.push({ who: c[0]!, de: c[1]!, vi: c[2]! });
      say(c[1]!);
    } else if (kind === 'D') {
      need(4);
      L.talk.push({ who: 'Du', de: c[0]!, vi: c[1]!, wrong: [c[2]!, c[3]!] });
      say(c[0]!, c[2]!, c[3]!);
    } else if (kind === 'c') {
      need(4);
      L.check = { q: c[0]!, options: c.slice(1, 4) };
    } else bad('không hiểu dòng này');
  }

for (const [k, l] of lessons.entries()) {
  teach[k]!.forEach((t) => known.add(t));
  for (const u of uses[k]!) {
    const off = tokens(u.text).filter((t) => !known.has(t));
    if (off.length) errors.push(`bài ${l.n}: ${off.join(' ')} ← ${u.text}`);
  }
  if (l.words.length !== 10 || l.quiz.length !== 5 || l.mistakes.length !== 2 || l.examples.length < 3 || l.talk.length < 6 || !l.pattern || !l.check.q) errors.push(`bài ${l.n}: thiếu phần (${l.words.length} từ, ${l.quiz.length} câu, ${l.talk.length} lời)`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  fs.writeFileSync('content/de/a1.json', `${JSON.stringify({ $comment: 'Ghi từ content/de/a1-*.txt bằng scripts/build-de-a1.ts, đừng sửa tay.', lessons }, null, 1)}\n`);
  // every word form and the lesson that teaches it, for scripts/build-scenes-ko-de.ts
  const first: Record<string, number> = Object.fromEntries(NAMES.map((n) => [n, 0]));
  teach.forEach((t, k) => t.forEach((w) => (first[w] ??= k + 1)));
  fs.writeFileSync('content/de/taught.json', `${JSON.stringify(first)}\n`);
}
console.log(`${lessons.length} bài, ${seen.size} từ, ${errors.length} lỗi`);
