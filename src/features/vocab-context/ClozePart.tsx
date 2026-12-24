import { useState, type ReactNode } from 'react';
import { McqRunner } from '@/features/daily/McqRunner';
import { cn } from '@/lib/utils';
import type { VocabSet } from '@/lib/vocab-context';

type Cloze = VocabSet['cloze'];

/** A gap-fill text with its questions one at a time beside it. */
export function ClozePart({ cloze, onFinish, extra }: { cloze: Cloze; onFinish: (score: number, total: number, passed: boolean) => void; extra: ReactNode }) {
  // the question on screen (null: finished) and the ones answered in this round
  const [at, setAt] = useState<{ current: string | null; filled: string[] }>({ current: cloze.items[0]!.id, filled: [] });
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ClozeText cloze={cloze} {...at} />
      <McqRunner
        items={cloze.items}
        doneText="Đạt yêu cầu, đã xong phần này."
        onStep={(id, answered) => setAt((s) => ({ current: id, filled: id === null ? [] : answered ? [...s.filled, id] : s.filled }))}
        onFinish={onFinish}
        extra={extra}
      />
    </div>
  );
}

/**
 * The gap being asked is marked, and a gap already answered holds the right word, so the text has been read in full
 * by the end. The translation comes last.
 */
function ClozeText({ cloze, current, filled }: { cloze: Cloze; current: string | null; filled: string[] }) {
  const gap = (label: string, key: number) => {
    const item = cloze.items.find((i) => label.startsWith(i.q))!;
    const shown = current === null || filled.includes(item.id);
    return (
      <span
        key={key}
        data-cloze={item.id}
        aria-current={current === item.id || undefined}
        className={cn(
          'mx-0.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-semibold',
          shown ? 'border-success/40 bg-success/10' : 'border-dashed border-input bg-muted/60 text-muted-foreground',
          current === item.id && 'border-solid border-primary bg-accent text-accent-foreground ring-2 ring-primary/30',
        )}
      >
        {item.q} {shown ? item.o[item.a] : '……'}
      </span>
    );
  };
  return (
    <article className="rounded-xl border bg-card p-5 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto" lang="en">
      <h2 className="mb-3 text-lg font-bold">{cloze.title}</h2>
      <div className="space-y-4 leading-[1.95]">
        {cloze.text.split('\n\n').map((p, k) => (
          <p key={k}>{p.split(/(\(\d+\) _+)/).map((s, i) => (/^\(\d+\) _+$/.test(s) ? gap(s, i) : s))}</p>
        ))}
      </div>
      {current === null && (
        <div className="mt-4 border-t pt-4 text-sm text-muted-foreground" lang="vi" data-testid="cloze-vi">
          <h3 className="mb-1 font-semibold text-foreground">Bản dịch</h3>
          <p className="whitespace-pre-line leading-relaxed">{cloze.vi}</p>
        </div>
      )}
    </article>
  );
}
