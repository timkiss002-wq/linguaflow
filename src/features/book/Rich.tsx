import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Block } from '@/lib/book';

/** Text with the light marks of the book: **bold**, *italic*, <u>underlined</u>, and new lines. Marks may be nested. */
export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let bold = false;
  let italic = false;
  let line = false;
  text.split(/(\*\*|\*|<\/?u>|\n)/).forEach((p, i) => {
    if (p === '**') bold = !bold;
    else if (p === '*') italic = !italic;
    else if (p === '<u>') line = true;
    else if (p === '</u>') line = false;
    else if (p === '\n') out.push(<br key={i} />);
    else if (p) {
      let el: ReactNode = p;
      if (line) el = <u className="font-semibold text-primary decoration-2 underline-offset-4">{el}</u>;
      if (italic) el = <i>{el}</i>;
      if (bold) el = <b className="font-semibold">{el}</b>;
      out.push(<Fragment key={i}>{el}</Fragment>);
    }
  });
  return <>{out}</>;
}

const BOX = {
  model: 'border-primary/30 bg-accent/50',
  note: 'bg-muted/50',
  warn: 'border-warning/40 bg-warning/5',
};

export function Blocks({ blocks, className }: { blocks: Block[]; className?: string }) {
  return (
    <div className={cn('space-y-3 leading-relaxed', className)}>
      {blocks.map((b, i) => (
        <One key={i} b={b} />
      ))}
    </div>
  );
}

function One({ b }: { b: Block }) {
  switch (b.t) {
    case 'p':
      return (
        <p>
          <Rich text={b.x} />
        </p>
      );
    case 'h':
      return (
        <h3 className="pt-1 font-semibold">
          <Rich text={b.x} />
        </h3>
      );
    case 'ul':
    case 'ol': {
      const List = b.t;
      return (
        <List className={cn('space-y-1 pl-5', b.t === 'ul' ? 'list-disc' : 'list-decimal')}>
          {b.x.map((x) => (
            <li key={x}>
              <Rich text={x} />
            </li>
          ))}
        </List>
      );
    }
    case 'table':
      return (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            {b.head.some(Boolean) && (
              <thead className="bg-muted/60 text-left">
                <tr>
                  {b.head.map((h, k) => (
                    <th key={k} className="px-3 py-2 font-semibold">
                      <Rich text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y">
              {b.rows.map((r, k) => (
                <tr key={k}>
                  {r.map((c, j) => (
                    <td key={j} className="px-3 py-2 align-top tabular-nums">
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'fig':
      // the charts are drawn in dark ink, so they keep a white sheet under them in every theme
      return (
        <div className="overflow-x-auto rounded-xl border bg-white p-3">
          <img src={`/book/${b.src}`} alt={b.alt} className="mx-auto block w-full min-w-[30rem] max-w-3xl" />
        </div>
      );
    default:
      return (
        <section className={cn('space-y-2.5 rounded-xl border px-4 py-3', BOX[b.t])}>
          {b.title && <h3 className="text-sm font-semibold">{b.title}</h3>}
          <Blocks blocks={b.b} />
        </section>
      );
  }
}
