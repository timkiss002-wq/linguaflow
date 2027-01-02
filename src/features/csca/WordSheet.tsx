import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useWordBox } from '@/features/vocab-context/useWordBox';
import { DropGap, MarkedGap, WordBoxHelp, WordBoxKeys, WordChips } from '@/features/vocab-context/wordBox';
import type { SheetRow } from '@/lib/csca/content';
import { shuffle } from '@/lib/hsk/session';
import { cn } from '@/lib/utils';
import { Glosses, Vi, Zh } from './Rich';

/**
 * The ten words just learnt, put into ten sentences (Chinese) or next to their meanings (maths). The first check is the
 * result; words in a wrong gap go back to the box until every gap is right.
 */
export function WordSheet({ rows, seed, math, onDone }: { rows: SheetRow[]; seed: number; math: boolean; onDone: (misses: Record<string, number>) => void }) {
  const gaps = rows.map((_, i) => i + 1);
  const words = useMemo(() => shuffle(rows.map((r) => r.word.hz), seed), [rows, seed]);
  const [locked, setLocked] = useState<number[]>([]);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const allRight = locked.length === rows.length;
  const box = useWordBox({ gaps, words, locked, off: allRight });
  const next = useRef<HTMLButtonElement>(null);
  const good = (n: number) => {
    const r = rows[n - 1]!;
    return box.placed[n] === r.word.hz || (!!r.also && box.placed[n] === r.also);
  };
  const check = () => {
    const ok = gaps.filter(good);
    if (!checked) setMisses(Object.fromEntries(gaps.filter((n) => !good(n)).map((n) => [rows[n - 1]!.word.id, 1])));
    setChecked(true);
    setLocked(ok);
    box.setPlaced(Object.fromEntries(ok.map((n) => [n, box.placed[n]!])));
    box.letGo();
    window.scrollTo?.({ top: 0 });
  };
  useEffect(() => {
    if (allRight) next.current?.focus({ preventScroll: true });
  }, [allRight]);

  return (
    <div className="space-y-4" data-testid="csca-sheet">
      {!allRight && (
        <Card className="sticky top-14 z-20 space-y-2 rounded-2xl p-4">
          <WordBoxHelp />
          <WordChips box={box} lang="zh" className="text-lg" />
        </Card>
      )}
      {checked && (
        <p className={cn('font-medium', allRight ? 'text-success' : 'text-destructive')} role="status">
          Lần đầu đúng {rows.length - Object.keys(misses).length}/{rows.length}.{!allRight && ' Điền lại các ô đỏ cho đúng để đi tiếp.'}
        </p>
      )}
      <Card className="divide-y rounded-2xl">
        {rows.map((r, i) => {
          const n = i + 1;
          const done = locked.includes(n);
          const gap = done ? <MarkedGap n={n} word={box.placed[n]} answer={box.placed[n]!} className="text-lg" /> : <DropGap box={box} n={n} className={cn('min-w-24 text-lg', checked && !box.placed[n] && 'border-destructive bg-destructive/10 text-destructive')} />;
          return (
            <div key={r.word.id} className="space-y-1 px-4 py-3 sm:px-5" data-row={r.word.hz}>
              {math ? (
                <p className="flex flex-wrap items-center gap-3">
                  <span lang="zh">{gap}</span> <span><Vi text={r.after} /></span>
                </p>
              ) : (
                <p className="text-xl leading-[2.75rem]" lang="zh">
                  <Zh text={r.before} />
                  {gap}
                  <Zh text={r.after} />
                </p>
              )}
              {!done && <Glosses items={r.gloss} />}
              {done && (
                <p className="text-sm text-muted-foreground">
                  {r.vi && <><Vi text={r.vi} /> · </>}
                  <b lang="zh">{r.word.hz}</b> {r.word.py}{!math && <> · <Vi text={r.word.vi} /></>}
                  {misses[r.word.id] && <span className="text-destructive"> · lần đầu sai</span>}
                </p>
              )}
            </div>
          );
        })}
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="hidden sm:block">{!allRight && <WordBoxKeys words={words.length} />}</div>
        {allRight ? (
          <Button ref={next} size="lg" className="ml-auto" onClick={() => onDone(misses)}>
            Xong <ArrowRight />
          </Button>
        ) : (
          <Button size="lg" className="ml-auto" variant={box.empty.length ? 'outline' : 'default'} disabled={checked && box.empty.length > 0} onClick={check}>
            Kiểm tra{box.empty.length > 0 && ` (còn ${box.empty.length} ô trống)`}
          </Button>
        )}
      </div>
    </div>
  );
}
