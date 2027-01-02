import { ArrowRight, Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useSpeech } from '@/features/audio/useSpeech';
import { typedRight, type ReviewQuestion } from '@/lib/csca/content';
import { cn } from '@/lib/utils';
import { Vi, Zh } from './Rich';

const TASK = { meaning: 'Chọn nghĩa của từ', gap: 'Chọn từ điền vào chỗ trống', type: 'Nhìn nghĩa, gõ lại chữ Hán' };

/** Words due for review. Pinyin and sound come only after the answer; a missed question comes back at the end. */
export function WordReview({ questions, onFinish }: { questions: ReviewQuestion[]; onFinish: (misses: Record<string, number>) => void }) {
  const [queue, setQueue] = useState(questions);
  const [pos, setPos] = useState(0);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [state, setState] = useState<{ ok: boolean; picked?: string } | null>(null);
  const [typed, setTyped] = useState('');
  const [copied, setCopied] = useState(false);
  const speech = useSpeech('zh');
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const q = queue[pos]!;
  const ready = !!state && (state.ok || q.kind !== 'type' || copied);

  const judge = (ok: boolean, picked?: string) => {
    if (state) return;
    setState({ ok, picked });
    void speech.play(q.word.id, q.word.hz, 0.85);
    if (ok) return;
    setTyped('');
    setMisses((m) => ({ ...m, [q.word.id]: (m[q.word.id] ?? 0) + 1 }));
    setQueue((all) => [...all, q]);
  };
  const enter = () => {
    if (!typed.trim()) return;
    const ok = typedRight(q.word, typed);
    if (!state) judge(ok);
    else if (ok) setCopied(true);
  };
  const go = () => {
    if (pos + 1 >= queue.length) return onFinish(misses);
    setPos(pos + 1);
    setState(null);
    setTyped('');
    setCopied(false);
  };
  useEffect(() => {
    if (ready) next.current?.focus({ preventScroll: true });
    else if (q.kind === 'type') input.current?.focus({ preventScroll: true });
  }, [ready, pos, state, q.kind]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (q.kind === 'type' || state || e.ctrlKey || e.metaKey) return;
      const o = '1234'.includes(e.key) ? q.options[Number(e.key) - 1] : undefined;
      if (o) judge(o === q.answer, o);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const shown = state && q.kind === 'gap' ? q.answer : null;
  return (
    <div className="mx-auto max-w-2xl space-y-4" data-testid="csca-review" data-kind={q.kind}>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Progress value={(pos / queue.length) * 100} className="h-1.5 flex-1" />
        <span className="tabular-nums">{pos + 1}/{queue.length}</span>
      </div>
      <Card className="space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="space-y-2 text-center">
          <p className="text-sm text-muted-foreground">{TASK[q.kind]}</p>
          {q.kind === 'meaning' && <p lang="zh" className="text-4xl font-bold" data-word={q.word.hz}>{q.word.hz}</p>}
          {q.kind === 'type' && <p className="text-2xl font-bold" data-word={q.word.hz}><Vi text={q.word.vi} /></p>}
          {q.kind === 'gap' && (
            <>
              <p className="text-xl leading-loose" data-word={q.word.hz}>
                <Zh text={q.before} />
                <span lang="zh" className="mx-1 inline-block min-w-16 border-b-2 border-foreground/70 font-bold text-success">{shown ?? '\u00a0'}</span>
                <Zh text={q.after} />
              </p>
              {q.vi && <p className="text-muted-foreground"><Vi text={q.vi} /></p>}
            </>
          )}
        </div>
        {q.kind === 'type' ? (
          <div className="mx-auto max-w-md space-y-2">
            <Input
              ref={input}
              lang="zh"
              value={typed}
              disabled={ready}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
                e.preventDefault();
                enter();
              }}
              placeholder={state && !state.ok ? 'Gõ lại từ đúng… (Enter)' : 'Gõ chữ Hán rồi Enter'}
              className="h-12 text-center text-xl"
              autoComplete="off"
              spellCheck={false}
              aria-label="Chữ Hán"
            />
            {!state && (
              <button type="button" className="w-full text-sm text-muted-foreground underline-offset-2 hover:underline" onClick={() => judge(false)}>
                Chưa nhớ, xem đáp án
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o, k) => (
              <button key={o} type="button" disabled={!!state} onClick={() => judge(o === q.answer, o)} className={cn('flex min-h-12 items-center gap-3 rounded-xl border bg-card px-4 py-2 text-left', q.kind === 'gap' && 'text-xl', !state && 'hover:border-primary/60 hover:bg-accent', state && o === q.answer && 'border-success bg-success/10 font-semibold', state?.picked === o && o !== q.answer && 'border-destructive bg-destructive/10')}>
                <span className="text-xs tabular-nums text-muted-foreground">{k + 1}</span>
                <span>{q.kind === 'gap' ? <span lang="zh">{o}</span> : <Vi text={o} />}</span>
              </button>
            ))}
          </div>
        )}
        {state && (
          <div className={cn('space-y-1 rounded-xl border p-4', state.ok ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5')} role="status">
            <p className="flex items-center gap-1.5 font-semibold">
              {state.ok ? <Check className="size-5 text-success" aria-hidden /> : <X className="size-5 text-destructive" aria-hidden />}
              {state.ok ? 'Đúng rồi' : q.kind === 'type' ? 'Gõ lại từ đúng rồi đi tiếp' : 'Chưa đúng, câu này sẽ hỏi lại ở cuối'}
            </p>
            <p><b lang="zh" className="text-xl">{q.word.hz}</b> {q.word.py} · <Vi text={q.word.vi} /></p>
            <p className="text-sm"><Zh text={q.word.zh} /> <span className="text-muted-foreground"><Vi text={q.word.ex} /></span></p>
            {ready && (
              <Button ref={next} className="!mt-3 w-full" onClick={go}>
                Tiếp (Enter) <ArrowRight />
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
