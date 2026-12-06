import { Fragment } from 'react';
import type { ExampleNote } from '@/lib/hsk/words';

/**
 * Chinese text with the outside words explained right after them, the way the learner writes it in the sheet:
 * 上海（Shànghǎi – Thượng Hải）.
 */
export function Annotated({ text, notes }: { text: string; notes?: ExampleNote[] }) {
  if (!notes?.length) return <>{text}</>;
  const parts: { s: string; note?: ExampleNote }[] = [];
  let rest = text;
  while (rest) {
    let best: { i: number; n: ExampleNote } | null = null;
    for (const n of notes) {
      const i = rest.indexOf(n.w);
      if (i >= 0 && (!best || i < best.i)) best = { i, n };
    }
    if (!best) {
      parts.push({ s: rest });
      break;
    }
    if (best.i > 0) parts.push({ s: rest.slice(0, best.i) });
    parts.push({ s: best.n.w, note: best.n });
    rest = rest.slice(best.i + best.n.w.length);
  }
  return (
    <>
      {parts.map((p, i) =>
        p.note ? (
          <Fragment key={i}>
            <span className="underline decoration-dotted underline-offset-4">{p.s}</span>
            <span className="text-[0.6em] font-normal text-muted-foreground" lang="vi">
              （{p.note.py} – {p.note.vi}）
            </span>
          </Fragment>
        ) : (
          <Fragment key={i}>{p.s}</Fragment>
        ),
      )}
    </>
  );
}
