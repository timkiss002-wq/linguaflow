import { ArrowRight, CheckCircle2, Lightbulb, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps, type DragEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { insertAt, placesRight, rightOrder, scramble } from '@/lib/hsk/arrange';
import { pointOfSentence, type GrammarSentence } from '@/lib/hsk/grammar';
import { cn } from '@/lib/utils';
import { PointNote } from './PointLesson';

const CHIP = 'inline-flex min-h-11 select-none items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** A piece: a span that acts as a button, because a real <button> cannot be dragged in every browser. */
function Piece({ off, onPress, className, ...rest }: { off: boolean; onPress: () => void } & Omit<ComponentProps<'span'>, 'onClick' | 'onKeyDown'>) {
  return (
    <span
      role="button"
      tabIndex={off ? -1 : 0}
      aria-disabled={off}
      onClick={() => !off && onPress()}
      onKeyDown={(e) => {
        if (off || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        onPress();
      }}
      className={cn(CHIP, className)}
      {...rest}
    />
  );
}

/**
 * One sentence to put in order: drag the pieces onto the line, drag them there to change the order, or click (a piece goes
 * to the end, a click on the line takes it back). Keys: 1–9, Backspace, Enter. The first check is the result; a wrong
 * sentence has to be put right before the next one, as in the gap-fill.
 */
export function ArrangeSentence({ sentence, seed, badge, onChecked, onDone }: { sentence: GrammarSentence; seed: number; badge: 'new' | 'again' | null; onChecked: (right: boolean) => void; onDone: () => void }) {
  // "new" is about the moment the sentence appears: its first check already makes it a known one
  const [asBadge] = useState(badge);
  const [pieces] = useState(() => scramble(sentence, seed));
  const [line, setLine] = useState<number[]>([]);
  const [first, setFirst] = useState<boolean | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  /** where the dragged piece would land */
  const [landing, setLanding] = useState<number | null>(null);
  const lineBox = useRef<HTMLDivElement>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const speech = useSpeech('zh');
  const point = pointOfSentence(sentence.id);

  const laid = line.map((i) => pieces[i]!);
  const full = line.length === pieces.length;
  const solved = first !== null && full && rightOrder(sentence, laid);
  const marks = first !== null ? placesRight(sentence, laid) : [];
  const end = /[。？！]$/.exec(sentence.zh)?.[0];

  const add = (i: number) => {
    if (!solved && !line.includes(i)) setLine([...line, i]);
  };
  const take = (i: number) => {
    if (!solved) setLine(line.filter((x) => x !== i));
  };
  const check = (giveUp = false) => {
    if (first !== null || (!full && !giveUp)) return;
    const right = full && rightOrder(sentence, laid);
    setFirst(right);
    onChecked(right);
  };

  /** the place under the pointer: before the first piece whose middle is to its right, on the same row */
  const placeAt = (e: DragEvent) => {
    const chips = [...(lineBox.current?.querySelectorAll<HTMLElement>('[data-laid]') ?? [])];
    const k = chips.findIndex((c) => {
      const r = c.getBoundingClientRect();
      return e.clientY < r.top || (e.clientY < r.bottom && e.clientX < r.left + r.width / 2);
    });
    return k < 0 ? chips.length : k;
  };
  const dragOf = (i: number) => ({
    draggable: !solved,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData('text/plain', String(i));
      e.dataTransfer.effectAllowed = 'move';
      // after the browser has taken its picture of the piece
      setTimeout(() => setDragged(i));
    },
    onDragEnd: () => {
      setDragged(null);
      setLanding(null);
    },
  });
  const dropped = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const raw = e.dataTransfer.getData('text/plain');
    const i = /^\d+$/.test(raw) ? Number(raw) : -1;
    setDragged(null);
    setLanding(null);
    return i >= 0 && i < pieces.length && !solved ? i : null;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (solved || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= pieces.length) add(Number(e.key) - 1);
      else if (e.key === 'Backspace') setLine(line.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  // everything laid: Enter checks; right: Enter goes on
  const ready = full && first === null;
  useEffect(() => {
    if (ready) checkButton.current?.focus({ preventScroll: true });
    else if (solved) nextButton.current?.focus({ preventScroll: true });
  }, [ready, solved]);

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5 shadow-soft sm:p-6" data-testid="zh-arrange" data-item={sentence.id}>
      {asBadge && <Badge variant={asBadge === 'new' ? 'warning' : 'secondary'}>{asBadge === 'new' ? 'Câu mới' : 'Ôn lại'}</Badge>}
      <p className="text-lg font-medium leading-relaxed">{sentence.vi}</p>

      <div
        ref={lineBox}
        role="group"
        aria-label="Câu của bạn"
        lang="zh"
        data-line
        onDragOver={(e) => {
          e.preventDefault();
          if (!solved) setLanding(placeAt(e));
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setLanding(null);
        }}
        onDrop={(e) => {
          const at = placeAt(e);
          const i = dropped(e);
          if (i !== null) setLine(insertAt(line, i, at));
        }}
        className={cn('flex min-h-[4.5rem] flex-wrap items-center gap-y-2 rounded-xl border-2 border-dashed p-3', landing !== null && 'border-primary bg-accent/50', solved && 'border-solid border-success bg-success/5', first !== null && !solved && 'border-destructive/50')}
      >
        {!line.length && landing === null && (
          <span className="text-sm text-muted-foreground" lang="vi">
            Kéo các mảnh vào đây theo đúng thứ tự
          </span>
        )}
        {line.map((i, k) => (
          <span key={i} className="inline-flex items-stretch">
            <span className={cn('mx-0.5 w-1 rounded-full', landing === k && 'bg-primary')} aria-hidden />
            <Piece
              data-laid={i}
              off={solved}
              onPress={() => take(i)}
              title={solved ? undefined : 'Kéo để đổi chỗ, bấm để bỏ ra'}
              {...dragOf(i)}
              className={cn(
                solved ? 'border-success bg-success/10' : first === null ? 'cursor-grab border-primary/40 bg-accent text-accent-foreground hover:border-primary' : marks[k] ? 'cursor-grab border-success bg-success/10' : 'cursor-grab border-destructive bg-destructive/10',
                dragged === i && 'opacity-40',
              )}
            >
              {pieces[i]}
            </Piece>
          </span>
        ))}
        {landing === line.length && <span className="mx-0.5 h-11 w-1 rounded-full bg-primary" aria-hidden />}
        {line.length > 0 && <span className="ml-1 text-xl">{end}</span>}
      </div>

      {!solved && (
        <>
          {first !== null ? (
            <p className="text-sm font-medium text-destructive">Xếp lại cho đúng (mảnh đỏ là chưa đúng chỗ) để sang câu tiếp.</p>
          ) : (
            <p className="flex gap-1.5 text-sm text-muted-foreground">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              Kéo mảnh lên dòng trên, kéo qua lại để đổi chỗ. Hoặc bấm lần lượt từng mảnh.
            </p>
          )}
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Các mảnh"
            lang="zh"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const i = dropped(e);
              if (i !== null) take(i);
            }}
          >
            {pieces.map((p, i) => {
              const used = line.includes(i);
              return (
                <Piece
                  key={i}
                  data-piece={i}
                  off={used}
                  onPress={() => add(i)}
                  {...dragOf(i)}
                  draggable={!used}
                  className={cn(used ? 'border-dashed text-muted-foreground opacity-40' : 'cursor-grab border-input/60 bg-card shadow-sm hover:border-primary hover:bg-accent active:cursor-grabbing', dragged === i && 'opacity-40')}
                >
                  <span className="text-xs font-bold text-muted-foreground" aria-hidden>
                    {i + 1}
                  </span>
                  {p}
                </Piece>
              );
            })}
          </div>
        </>
      )}

      {first !== null && (
        <div className="space-y-2 border-t pt-4" data-testid="zh-arrange-answer" role="status">
          <p className={cn('flex items-center gap-1.5 text-sm font-semibold', first ? 'text-success' : 'text-destructive')}>
            {first ? <CheckCircle2 className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
            {first ? 'Đúng ngay lần đầu' : 'Chưa đúng'}
          </p>
          {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}
          <p className="text-xl leading-relaxed" lang="zh">
            <span className="text-sm font-semibold" lang="vi">
              Câu đúng:{' '}
            </span>
            {sentence.zh}
            <button type="button" className="ml-1.5 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => void speech.play(sentence.id, sentence.zh, 0.85)} aria-label="Nghe câu">
              <Volume2 className="size-4" />
            </button>
          </p>
          <p className="text-sm text-muted-foreground">{sentence.py}</p>
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
            <p className="text-sm">
              <b>{point.title}</b> · <span lang="zh">{point.pattern}</span>
            </p>
            <PointNote point={point} />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* no keyboard on a phone */}
        <p className="hidden text-xs text-muted-foreground sm:block">{!solved && `Phím tắt: 1–${pieces.length} để xếp lần lượt, Backspace để bỏ mảnh cuối.`}</p>
        {solved ? (
          <Button ref={nextButton} className="ml-auto" onClick={onDone}>
            Câu tiếp <ArrowRight />
          </Button>
        ) : (
          first === null && (
            <div className="ml-auto flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => check(true)}>
                Chưa biết — xem đáp án
              </Button>
              <Button ref={checkButton} onClick={() => check()} disabled={!full}>
                Kiểm tra
              </Button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
