import { useEffect, useRef, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import type { Item } from '@/lib/grammar-ways';
import { cn } from '@/lib/utils';
import { Next } from './CardsRun';
import { Note, swapOf } from './Parts';

type ChatItem = Extract<Item, { way: 'chat' }>;

/** Way 3: a chat with Linh for each point. The right answer moves the talk on; a wrong one has to be answered again. */
export function ChatRun({ items, date, onFirst, onDone }: { items: ChatItem[]; date: string; onFirst: (key: string, right: boolean) => void; onDone: () => void }) {
  const [pos, setPos] = useState(0);
  /** the wrong answer was given to the line on the screen */
  const [slip, setSlip] = useState(false);
  /** the last line of a talk was answered: wait before the next talk */
  const [ended, setEnded] = useState(false);
  const item = items[pos]!;
  const start = items.findIndex((i) => i.point.id === item.point.id);
  const thread = items.slice(start, pos);
  const box = useRef<HTMLDivElement | null>(null);
  const options = swapOf(item.key, date) ? [item.line.wrong, item.line.right] : [item.line.right, item.line.wrong];

  const answer = (text: string) => {
    if (ended) return;
    if (text !== item.line.right) {
      if (!slip) onFirst(item.key, false);
      setSlip(true);
      return;
    }
    if (!slip) onFirst(item.key, true);
    if (items[pos + 1]?.point.id === item.point.id) {
      setSlip(false);
      setPos(pos + 1);
    } else setEnded(true);
  };
  const go = () => {
    if (pos + 1 >= items.length) return onDone();
    setSlip(false);
    setEnded(false);
    setPos(pos + 1);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = '12'.indexOf(e.key);
      if (k >= 0 && !e.repeat) answer(options[k]!);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: 'nearest' });
  }, [pos, slip, ended]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={((pos + (ended ? 1 : 0)) / items.length) * 100} className="h-2.5 flex-1" label="Tiến độ" />
        <span className="text-xs tabular-nums text-muted-foreground">
          Tin {pos + 1}/{items.length}
        </span>
      </div>
      <section className="space-y-4 rounded-2xl border bg-card p-6 shadow-soft">
        <p className="text-sm font-medium text-muted-foreground">Linh nhắn tin cho bạn. Chọn câu trả lời đúng ngữ pháp.</p>
        <div className="space-y-2.5" lang="en" aria-live="polite">
          {thread.map((i) => (
            <Turn key={i.key} say={i.line.say} reply={i.line.right} />
          ))}
          <Turn say={item.line.say} reply={ended ? item.line.right : undefined} />
        </div>
        {slip && !ended && (
          <Note ok={false}>
            <p>Linh chưa hiểu câu đó. Chọn lại câu còn lại nhé.</p>
            <p className="text-muted-foreground">{item.point.rule}</p>
          </Note>
        )}
        <div ref={box}>
          {ended ? (
            <Next onClick={go} label={pos + 1 >= items.length ? 'Xem kết quả' : 'Đoạn chat tiếp'} />
          ) : (
            <div className="grid gap-2" role="group" aria-label="Các câu trả lời">
              {options.map((o, k) => (
                <button
                  key={o}
                  type="button"
                  disabled={slip && o === item.line.wrong}
                  onClick={() => answer(o)}
                  className={cn(
                    'flex min-h-12 items-center gap-3 rounded-xl border bg-card px-4 py-2 text-left font-medium hover:border-primary/50 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    slip && o === item.line.wrong && 'border-destructive/50 bg-destructive/5 text-muted-foreground line-through',
                  )}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">{k + 1}</span>
                  <span lang="en">{o}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Turn({ say, reply }: { say: string; reply?: string }) {
  return (
    <>
      <div className="flex items-end gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-warm-soft text-sm font-bold text-warm-foreground" aria-label="Linh">
          L
        </span>
        <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-muted px-4 py-2">{say}</p>
      </div>
      {reply && <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-primary-foreground">{reply}</p>}
    </>
  );
}
