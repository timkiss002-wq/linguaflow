import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { toPinyin } from '@/lib/chinese/pinyin';
import { optionsOf, type Choice } from '@/lib/hsk/choice';
import { cn } from '@/lib/utils';
import type { VocabWord } from './api';

const LETTERS = ['A', 'B', 'C'];

/**
 * Read the passage, answer the ★ question (keys A–C or 1–3), then see why (Enter goes on). Before the answer nothing is
 * translated, and the word being learnt is not pointed out: the learner has to read.
 */
export function ChoiceCard({ word, choice, onAnswer, onNext }: { word: VocabWord; choice: Choice; onAnswer: (picked: string, right: boolean) => void; onNext: () => void }) {
  const [options] = useState(() => optionsOf(choice));
  const [picked, setPicked] = useState<string | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [before, after] = choice.zh.split(`[${word.term}]`);
  const right = picked === choice.right;

  const pick = (o: string) => {
    if (picked) return;
    setPicked(o);
    onAnswer(o, o === choice.right);
  };

  useEffect(() => {
    if (picked) return next.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const i = /^[1-3]$/.test(e.key) ? Number(e.key) - 1 : LETTERS.indexOf(e.key.toUpperCase());
      const o = options[i];
      if (!o) return;
      e.preventDefault();
      pick(o);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listens again only once an answer is given
  }, [picked]);

  return (
    <div className="space-y-5 text-left" data-testid="choice-card">
      <p className="text-xl leading-loose" lang="zh">
        {before}
        <span className={cn(picked && 'rounded bg-primary/15 px-0.5 font-semibold')}>{word.term}</span>
        {after}
      </p>
      <p className="text-lg font-semibold" lang="zh">
        <span aria-hidden>★ </span>
        {choice.ask}
      </p>

      <div className="grid gap-2" role="group" aria-label="Các đáp án">
        {options.map((o, i) => (
          <button
            key={o}
            type="button"
            // not `disabled`: the marks and pinyin stay readable by a screen reader
            aria-disabled={Boolean(picked)}
            onClick={() => pick(o)}
            className={cn(
              'flex min-h-12 items-center gap-3 rounded-md border bg-background px-4 py-2 text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              !picked && 'hover:border-primary hover:bg-accent',
              picked && 'cursor-default',
              picked && o === choice.right && 'border-success bg-success/10',
              picked === o && !right && 'border-destructive bg-destructive/10',
            )}
          >
            <span className="font-semibold text-muted-foreground">{LETTERS[i]}</span>
            <span>
              <span className="text-lg" lang="zh">
                {o}
              </span>
              {picked && <span className="block text-sm text-muted-foreground">{toPinyin(o)}</span>}
            </span>
          </button>
        ))}
      </div>

      {picked && (
        <div className={cn('space-y-2 rounded-md p-3 text-sm', right ? 'bg-success/10' : 'bg-muted/60')} role="status" data-mark={right ? 'right' : 'wrong'}>
          <p className={cn('font-medium', right ? 'text-success' : 'text-destructive')}>{right ? 'Đúng!' : `Chưa đúng, đáp án là ${LETTERS[options.indexOf(choice.right)]}`}</p>
          <p>{choice.why}</p>
          <p>
            <b lang="zh">{word.term}</b>
            {word.reading && ` (${word.reading})`} = {word.meaning_vi ?? '—'}
          </p>
          <p className="text-muted-foreground">{choice.py}</p>
          <p className="text-muted-foreground">{choice.vi}</p>
        </div>
      )}
      {picked && (
        <Button ref={next} className="w-full" onClick={onNext}>
          Tiếp <span className="text-xs opacity-75">(Enter)</span> <ArrowRight />
        </Button>
      )}
    </div>
  );
}
