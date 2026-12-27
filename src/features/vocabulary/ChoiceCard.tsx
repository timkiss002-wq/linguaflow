import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useHskBook } from '@/features/hsk/api';
import { toPinyin } from '@/lib/chinese/pinyin';
import { optionsOf, type Choice } from '@/lib/hsk/choice';
import { cn } from '@/lib/utils';

/**
 * Read the passage, choose the word (keys 1–4), then see why (Enter goes on). No meaning, pinyin or hint is shown before
 * the answer: it would give the word away.
 */
export function ChoiceCard({ word, choice, onAnswer, onNext }: { word: string; choice: Choice; onAnswer: (picked: string) => void; onNext: () => void }) {
  const [options] = useState(() => optionsOf(word, choice));
  const [picked, setPicked] = useState<string | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const book = useHskBook().data;
  const [before, after] = choice.zh.split(`[${word}]`);
  const right = picked === word;

  const pick = (o: string) => {
    if (picked) return;
    setPicked(o);
    onAnswer(o);
  };

  useEffect(() => {
    if (picked) return next.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const o = /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat ? options[Number(e.key) - 1] : undefined;
      if (!o) return;
      e.preventDefault();
      pick(o);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listens again only once an answer is given
  }, [picked]);

  return (
    <div className="space-y-5" data-testid="choice-card">
      <p className="text-xl leading-loose" lang="zh">
        {before}
        <span className={cn('mx-1 inline-block min-w-16 border-b-2 border-primary text-center font-semibold', picked ? 'text-success' : 'text-primary')}>{picked ? word : '\u00a0'}</span>
        {after}
      </p>

      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Các đáp án">
        {options.map((o, i) => {
          const gloss = picked ? book?.byId.get(book.idsOf.get(o)?.[0] ?? '') : undefined;
          return (
            <button
              key={o}
              type="button"
              // not `disabled`: the marks and meanings stay readable by a screen reader
              aria-disabled={Boolean(picked)}
              onClick={() => pick(o)}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-md border bg-background px-4 py-2 text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                !picked && 'hover:border-primary hover:bg-accent',
                picked && 'cursor-default',
                picked && o === word && 'border-success bg-success/10',
                picked === o && !right && 'border-destructive bg-destructive/10',
              )}
            >
              <span className="text-sm text-muted-foreground">{i + 1}</span>
              <span>
                <span className="text-xl" lang="zh">
                  {o}
                </span>
                {picked && (
                  <span className="block text-sm text-muted-foreground">
                    {gloss?.py ?? toPinyin(o)}
                    {gloss?.vi && ` · ${gloss.vi}`}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {picked && (
        <div className={cn('space-y-2 rounded-md p-3 text-sm', right ? 'bg-success/10' : 'bg-muted/60')} aria-live="polite">
          <p className={cn('font-medium', right ? 'text-success' : 'text-destructive')}>
            {right ? 'Đúng rồi!' : 'Chưa đúng, đáp án là '}
            {!right && <span lang="zh">{word}</span>}
          </p>
          {choice.why && <p>{choice.why}</p>}
          <p className="text-muted-foreground">{choice.py}</p>
          <p className="text-muted-foreground">{choice.vi}</p>
        </div>
      )}
      {picked && (
        <Button ref={next} className="w-full" onClick={onNext}>
          Next <ArrowRight />
        </Button>
      )}
    </div>
  );
}
