import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { normalise, sameAnswer, type FixedExercise } from '@/lib/english-it';
import { cn } from '@/lib/utils';

/**
 * One exercise as a worksheet: fill everything in, check once (that first check is the score), then type each wrong
 * answer again until it is the same as the key. Enter goes to the next box.
 */
export function FixedRunner({ ex, onDone }: { ex: FixedExercise; onDone: (score: number, total: number) => void }) {
  const [typed, setTyped] = useState<Record<string, string>>({});
  /** result of the first check; null = not checked yet */
  const [first, setFirst] = useState<Record<string, boolean> | null>(null);
  const [again, setAgain] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);

  const fixed = (id: string, value = again[id] ?? '') => sameAnswer(value, ex.items.find((i) => i.id === id)!.a);
  const score = first ? Object.values(first).filter(Boolean).length : 0;
  const left = first ? ex.items.filter((i) => !first[i.id] && !fixed(i.id)).length : 0;

  const focusFrom = (from: Element | null) => {
    const boxes = [...(form.current?.querySelectorAll<HTMLElement>('[data-box]:not(:disabled)') ?? [])];
    const next = boxes[from ? boxes.indexOf(from as HTMLElement) + 1 : 0] ?? form.current?.querySelector<HTMLElement>('[data-check]');
    next?.focus();
  };
  const onEnter = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    focusFrom(e.currentTarget);
  };

  const check = () => {
    const result = Object.fromEntries(ex.items.map((i) => [i.id, sameAnswer(typed[i.id] ?? '', i.a)]));
    setFirst(result);
    const right = Object.values(result).filter(Boolean).length;
    if (right === ex.items.length) onDone(right, ex.items.length);
    else setTimeout(() => focusFrom(null));
  };
  const retype = (id: string, value: string) => {
    if (!first) return;
    setAgain({ ...again, [id]: value });
    if (left === 1 && !fixed(id) && fixed(id, value)) onDone(score, ex.items.length);
  };
  const restart = () => {
    setTyped({});
    setAgain({});
    setFirst(null);
  };

  return (
    <form ref={form} className="max-w-4xl space-y-4" onSubmit={(e) => e.preventDefault()}>
      <p className="text-sm text-muted-foreground">{ex.intro}</p>
      <ol className="space-y-3">
        {ex.items.map((item) => {
          const ok = first?.[item.id];
          const value = typed[item.id] ?? '';
          const label = `Câu ${item.id}`;
          return (
            <li key={item.id}>
              <Card className={cn(ok === true && 'border-success/50', ok === false && 'border-destructive/40')}>
                <CardContent className="space-y-3 p-4">
                  <p className="font-medium" lang="en">
                    <span className="mr-2 text-muted-foreground tabular-nums">{item.id}.</span>
                    {item.q}
                  </p>
                  {ex.kind === 'choice' ? (
                    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
                      {item.o!.map((o, k) => (
                        <Button
                          key={o}
                          type="button"
                          variant={value === o ? 'default' : 'outline'}
                          aria-pressed={value === o}
                          disabled={first !== null}
                          {...(k === 0 ? { 'data-box': true } : {})}
                          onClick={() => setTyped({ ...typed, [item.id]: o })}
                          onKeyDown={(e) => {
                            const n = Number(e.key) - 1;
                            const pick = item.o![n];
                            if (!pick) return;
                            setTyped({ ...typed, [item.id]: pick });
                            focusFrom(e.currentTarget.parentElement!.querySelector('[data-box]'));
                          }}
                        >
                          <span lang="en">{o}</span>
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <Input
                      data-box
                      aria-label={label}
                      lang="en"
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      className={ex.kind === 'long' ? 'text-base' : 'max-w-sm text-base'}
                      value={value}
                      disabled={first !== null}
                      onChange={(e) => setTyped({ ...typed, [item.id]: e.target.value })}
                      onKeyDown={onEnter}
                    />
                  )}
                  {ok === true && (
                    <p className="flex gap-2 text-sm">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      <span>
                        <b>Đúng.</b> {item.w}
                      </span>
                    </p>
                  )}
                  {ok === false && (
                    <div className="space-y-2 text-sm">
                      <p className="flex gap-2">
                        <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                        <span>
                          Đáp án: <b lang="en">{item.a[0]}</b>. {item.w}
                        </span>
                      </p>
                      {fixed(item.id) ? (
                        <p className="font-medium text-success">Đã gõ lại đúng.</p>
                      ) : (
                        <Input
                          data-box
                          aria-label={`Gõ lại câu ${item.id}`}
                          placeholder="Gõ lại đáp án đúng"
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          className={ex.kind === 'long' ? 'text-base' : 'max-w-sm text-base'}
                          value={again[item.id] ?? ''}
                          onChange={(e) => {
                            const box = e.currentTarget;
                            const next = [...form.current!.querySelectorAll<HTMLElement>('[data-box]:not(:disabled)')];
                            const after = next[next.indexOf(box) + 1];
                            retype(item.id, box.value);
                            if (item.a.some((a) => normalise(a) === normalise(box.value))) setTimeout(() => after?.focus());
                          }}
                          onKeyDown={onEnter}
                        />
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>
      {first === null ? (
        <Button type="button" data-check onClick={check}>
          Kiểm tra
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-3" role="status">
          <p className="font-semibold tabular-nums">
            Đúng ngay lần đầu {score}/{ex.items.length} câu. {left ? `Còn ${left} câu cần gõ lại.` : 'Đã xong bài này.'}
          </p>
          <Button type="button" variant="outline" onClick={restart}>
            <RotateCcw /> Làm lại từ đầu
          </Button>
        </div>
      )}
    </form>
  );
}
