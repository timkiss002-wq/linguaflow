import { Check, X } from 'lucide-react';
import type { CscaQuestion, Passage } from '@/lib/csca/content';
import { cn } from '@/lib/utils';
import { Glosses, Vi, Zh } from './Rich';

export function PassageBox({ passage, at, gloss }: { passage: Passage; at?: number; gloss: boolean }) {
  return (
    <div className="space-y-3 rounded-xl border bg-muted/30 p-4" data-testid="csca-passage">
      {passage.zh.map((z, i) => (
        <p key={i} className="indent-8 text-lg leading-loose">
          <Zh text={z} at={at} />
        </p>
      ))}
      {gloss && <Glosses items={passage.gloss} />}
    </div>
  );
}

/** One multiple-choice question. `reveal`: the answer, its translation and the explanation are shown. */
export function QuestionCard({ q, picked, onPick, reveal, gloss = true, passage = true }: { q: CscaQuestion; picked?: number; onPick?: (k: number) => void; reveal: boolean; gloss?: boolean; passage?: boolean }) {
  const long = Math.max(...q.op.map((o) => o.replace(/\$[^$]+\$/g, (m) => 'x'.repeat(m.length / 3)).length)) > 14;
  return (
    <div className="space-y-4" data-testid="csca-question" data-q={q.id}>
      {passage && q.passage && <PassageBox passage={q.passage} at={q.st ? undefined : q.n} gloss={gloss} />}
      <div className="flex gap-2 text-xl leading-relaxed">
        <b className="tabular-nums">{q.n}.</b>
        {q.st ? <Zh text={q.st} /> : <span className="text-base leading-8 text-muted-foreground">Chọn từ cho chỗ trống （{q.n}）</span>}
      </div>
      {gloss && <Glosses items={q.gloss} />}
      <div className={cn('grid gap-2', !long && 'sm:grid-cols-2')}>
        {q.op.map((o, k) => (
          <button
            key={k}
            type="button"
            disabled={reveal || !onPick}
            aria-pressed={picked === k}
            onClick={() => onPick?.(k)}
            className={cn(
              'flex min-h-12 items-center gap-3 rounded-xl border bg-card px-4 py-2 text-left text-lg transition-colors',
              !reveal && 'hover:border-primary/60 hover:bg-accent',
              !reveal && picked === k && 'border-primary bg-primary/10',
              reveal && k === q.a && 'border-success bg-success/10 font-semibold',
              reveal && picked === k && k !== q.a && 'border-destructive bg-destructive/10',
            )}
          >
            <b className="text-sm text-muted-foreground">{'ABCD'[k]}</b>
            <span className="min-w-0 flex-1"><Zh text={o} /></span>
            {reveal && k === q.a && <Check className="size-4 shrink-0 text-success" aria-label="Đáp án đúng" />}
            {reveal && picked === k && k !== q.a && <X className="size-4 shrink-0 text-destructive" aria-label="Bạn chọn sai" />}
          </button>
        ))}
      </div>
      {reveal && (
        <div className={cn('space-y-2 rounded-xl border p-4', picked === q.a ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5')} role="status">
          <p className="font-semibold">{picked === q.a ? 'Đúng rồi' : picked === undefined ? `Chưa trả lời. Đáp án ${'ABCD'[q.a]}` : `Chưa đúng. Đáp án ${'ABCD'[q.a]}`}</p>
          {q.vi && <p><Vi text={q.vi} /></p>}
          <p className="text-muted-foreground"><Vi text={q.ex} /></p>
          {q.passage && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">Bản dịch đoạn văn</summary>
              <p className="mt-1 leading-relaxed text-muted-foreground"><Vi text={q.passage.vi} /></p>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
