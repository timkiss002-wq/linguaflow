import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Fragment } from 'react';
import { cn } from '@/lib/utils';

/** A formula. The source is our own content, never something the learner typed. */
export const Tex = ({ tex }: { tex: string }) => <span className="whitespace-nowrap" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false, strict: false }) }} />;

const HAN = /([\u3400-\u9fff\u2e80-\u2fdf《》]+(?:[，、…\u3400-\u9fff]*[\u3400-\u9fff])?)/;

/** Vietnamese text with formulas ($…$), line breaks and Chinese words inside. */
export function Vi({ text }: { text: string }) {
  return text.split(/(\$[^$]+\$|<br>)/).map((t, i) =>
    t === '<br>' ? <br key={i} /> : t.startsWith('$') && t.length > 1 ? <Tex key={i} tex={t.slice(1, -1)} /> : (
      <Fragment key={i}>{t.split(HAN).map((x, k) => (k % 2 ? <span key={k} lang="zh" className="font-medium text-foreground">{x}</span> : x))}</Fragment>
    ),
  );
}

/** Chinese text of the paper: formulas, [underlined] words, ＿＿ blanks, {24} gaps of a cloze passage (`at`: the one being asked). */
export function Zh({ text, at, className }: { text: string; at?: number; className?: string }) {
  return (
    <span lang="zh" className={className}>
      {text.split(/(\$[^$]+\$|\[[^\]]+\]|＿＿+|\{\d+\}|（\u3000\u3000）)/).map((t, i) => {
        if (!(i % 2)) return t;
        if (t.startsWith('$')) return <Tex key={i} tex={t.slice(1, -1)} />;
        if (t.startsWith('[')) return /^\[[甲乙丙丁]\]$/.test(t) ? <b key={i} className="text-primary">【{t[1]}】</b> : <u key={i} className="decoration-2 underline-offset-4">{t.slice(1, -1)}</u>;
        if (t.startsWith('{')) return <b key={i} className={cn('mx-0.5 rounded px-1', Number(t.slice(1, -1)) === at ? 'bg-primary text-primary-foreground' : 'bg-muted')}>（{t.slice(1, -1)}）</b>;
        if (t.startsWith('＿')) return <span key={i} className="mx-1 inline-block w-14 border-b-2 border-foreground/70" aria-label="chỗ trống" />;
        return <span key={i} className="whitespace-nowrap">（{'\u3000'}）</span>;
      })}
    </span>
  );
}

/** The harder words of a text, pinyin and meaning. */
export function Glosses({ items }: { items: string[][] }) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground" aria-label="Từ khó">
      {items.map(([hz, py, vi]) => (
        <li key={hz}>
          <span lang="zh" className="text-base text-foreground">{hz}</span> {py}: {vi}
        </li>
      ))}
    </ul>
  );
}
