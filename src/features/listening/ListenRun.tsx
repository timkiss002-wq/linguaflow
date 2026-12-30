import { ArrowRight, Check, Headphones, Pause, Play, RotateCcw, Turtle, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PART_NAME, answerText, isRight, type Segment } from '@/lib/listening';
import { cn } from '@/lib/utils';
import { ListenPicture } from './ListenPicture';
import { useSegmentAudio } from './useSegmentAudio';

/** start · answer: hearing it, words hidden · again: a second try · shown: the answer and the words */
type Stage = 'start' | 'answer' | 'again' | 'shown';

/**
 * A listening lesson part by part: hear a few lines, answer one question, hear it once more after a slip, then read the lines
 * with the answer marked and play any of them again. `onFirst` gets the first answer of each part.
 */
export function ListenRun({ segments, title, lead, onFirst, onDone }: { segments: Segment[]; title: string; lead: string; onFirst: (id: string, right: boolean) => void; onDone: (right: Record<string, boolean>) => void }) {
  const [pos, setPos] = useState(0);
  const [stage, setStage] = useState<Stage>('start');
  const [typed, setTyped] = useState('');
  const [slips, setSlips] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const firsts = useRef<Record<string, boolean>>({});
  const sound = useSegmentAudio();
  const box = useRef<HTMLInputElement>(null);
  const seg = segments[pos]!;
  const { q, lesson } = seg;

  const first = (right: boolean) => {
    if (seg.id in firsts.current) return;
    firsts.current[seg.id] = right;
    onFirst(seg.id, right);
  };
  const hear = (from = 0) => sound.play(seg, from);
  const start = () => {
    setStage('answer');
    hear();
  };
  const reveal = (right: boolean) => {
    first(right);
    setSolved(right);
    setStage('shown');
    sound.stop();
  };
  const give = (x: string) => {
    if ((stage !== 'answer' && stage !== 'again') || !x.trim() || slips.includes(x)) return;
    const right = isRight(q, x);
    if (right || stage === 'again') {
      if (!right) setSlips([...slips, x]);
      return reveal(right);
    }
    first(false);
    setSlips([x]);
    setTyped('');
    setStage('again');
    hear();
  };
  const next = () => {
    if (pos + 1 >= segments.length) {
      sound.stop();
      return onDone(firsts.current);
    }
    setPos(pos + 1);
    setTyped('');
    setSlips([]);
    setSolved(false);
    setStage('answer');
    sound.play(segments[pos + 1]!);
  };

  useEffect(() => {
    if ((stage === 'answer' || stage === 'again') && q.kind === 'gap') box.current?.focus();
  }, [stage, q, pos]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || q.kind !== 'choice' || (stage !== 'answer' && stage !== 'again')) return;
      const k = '123'.indexOf(e.key);
      if (k >= 0) give(q.options[k]!);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (stage === 'start')
    return (
      <section className="overflow-hidden rounded-2xl border bg-card shadow-soft">
        <ListenPicture lesson={lesson} speaker={null} className="h-[42vh]" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-primary">
              Part {lesson.part} · {PART_NAME[lesson.part]}
            </p>
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="mt-1 text-muted-foreground">{lead}</p>
            <p className="mt-2 text-sm text-muted-foreground">{segments.length} đoạn ngắn, mỗi đoạn một câu hỏi. Trả lời xong mới hiện lời thoại.</p>
          </div>
          <Button size="lg" onClick={start} autoFocus>
            <Headphones /> Bắt đầu nghe
          </Button>
        </div>
      </section>
    );

  const shown = stage === 'shown';
  const speaker = sound.playing && sound.line >= 0 ? (seg.lines[sound.line]?.who ?? null) : null;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="space-y-3 lg:sticky lg:top-20">
        <ListenPicture lesson={lesson} speaker={speaker} className="rounded-2xl border shadow-soft" />
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary" style={{ width: `${sound.ratio * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sound.playing ? (
            <Button size="sm" variant="outline" onClick={sound.pause}>
              <Pause /> Dừng
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => (sound.line >= 0 ? sound.resume() : hear())}>
              <Play /> {sound.line >= 0 ? 'Nghe tiếp' : 'Nghe lại đoạn này'}
            </Button>
          )}
          {sound.line >= 0 && (
            <Button size="sm" variant="ghost" onClick={() => hear()}>
              <RotateCcw /> Từ đầu
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={sound.toggleSlow} aria-pressed={sound.slow} className={cn(sound.slow && 'bg-accent text-primary')}>
            <Turtle /> Chậm hơn
          </Button>
        </div>
        {sound.missing && <p className="text-sm text-destructive">Chưa tải được đoạn ghi âm. Kiểm tra mạng rồi bấm nghe lại.</p>}
      </div>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft" aria-live="polite">
        <p className="flex justify-between gap-3 text-sm text-muted-foreground">
          <span>{lesson.title}</span>
          <span className="tabular-nums">
            Đoạn {pos + 1}/{segments.length}
          </span>
        </p>
        {q.kind === 'choice' ? (
          <>
            <h2 className="text-lg font-semibold leading-snug">{q.ask}</h2>
            <ul className="space-y-2">
              {q.options.map((o, i) => {
                const right = shown && i === q.right;
                const slip = slips.includes(o);
                return (
                  <li key={o}>
                    <button
                      type="button"
                      disabled={shown || slip}
                      onClick={() => give(o)}
                      className={cn('flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left', !shown && !slip && 'hover:border-primary/50 hover:bg-accent/50', right && 'border-success bg-success/10', slip && 'border-destructive/40 text-muted-foreground line-through')}
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold">{right ? <Check className="size-4 text-success" /> : slip ? <X className="size-4 text-destructive" /> : 'ABC'[i]}</span>
                      {o}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              give(typed);
            }}
            className="space-y-3"
          >
            <p className="text-lg font-semibold leading-loose">
              {q.before}
              {shown ? (
                <mark className="rounded bg-success/15 px-1.5 text-success">{answerText(q)}</mark>
              ) : (
                <Input ref={box} value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Từ còn thiếu" autoComplete="off" spellCheck={false} className="mx-1 inline-flex h-10 w-40 text-base" />
              )}
              {q.after}
            </p>
            {slips.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Bạn đã điền: <s>{slips.join(', ')}</s>
              </p>
            )}
            {!shown && (
              <Button type="submit" disabled={!typed.trim()}>
                Trả lời
              </Button>
            )}
          </form>
        )}

        {stage === 'again' && <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm">Chưa đúng. Đoạn này đang phát lại, bạn nghe thêm một lần rồi thử lại nhé.</p>}
        {!shown && (
          <button type="button" onClick={() => reveal(false)} className="text-sm text-muted-foreground underline-offset-2 hover:underline">
            Chưa nghe ra, xem đáp án
          </button>
        )}

        {shown && (
          <>
            <p className={cn('font-medium', solved ? 'text-success' : 'text-foreground')}>{solved ? (slips.length ? 'Đúng rồi, nghe lần hai là ra.' : 'Đúng ngay lần đầu.') : `Đáp án: ${answerText(q)}`}</p>
            <p className="text-sm">{seg.why}</p>
            <Script segment={seg} line={sound.line} onLine={hear} />
            <ul className="flex flex-wrap gap-2 text-sm" aria-label="Từ trong đoạn">
              {seg.words.map(([w, vi]) => (
                <li key={w} className="rounded-full border px-3 py-1">
                  <b className="font-semibold">{w}</b> · {vi}
                </li>
              ))}
            </ul>
            <Button onClick={next} autoFocus>
              {pos + 1 < segments.length ? 'Đoạn tiếp' : 'Xem kết quả'} <ArrowRight />
            </Button>
          </>
        )}
      </section>
    </div>
  );
}

/** The words of a part, the answer marked; a click plays from that line. */
export function Script({ segment, line, onLine }: { segment: Segment; line: number; onLine: (n: number) => void }) {
  const alone = Object.keys(segment.lesson.cast).length === 1;
  const mark = (text: string): ReactNode => {
    const at = text.indexOf(segment.key);
    if (at < 0) return text;
    return (
      <>
        {text.slice(0, at)}
        <mark className="rounded bg-warning/25 px-0.5 text-inherit">{segment.key}</mark>
        {text.slice(at + segment.key.length)}
      </>
    );
  };
  return (
    <ol className="space-y-0.5 rounded-xl bg-muted/40 p-2" aria-label="Lời thoại, bấm vào câu để nghe lại">
      {segment.lines.map((l, i) => (
        <li key={i}>
          <button type="button" onClick={() => onLine(i)} aria-current={line === i || undefined} className={cn('flex w-full gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-accent', line === i && 'bg-primary/10')}>
            {!alone && <span className="w-20 shrink-0 text-sm font-semibold text-primary">{l.who}</span>}
            <span>{mark(l.text)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** After the lesson: all parts one after the other, as in the test, with the words following. */
export function WholeTalk({ segments }: { segments: Segment[] }) {
  const sound = useSegmentAudio();
  const [at, setAt] = useState(-1);
  const [words, setWords] = useState(true);
  const go = (n: number, from = 0) => {
    const s = segments[n];
    setAt(s ? n : -1);
    if (s) sound.play(s, from, () => go(n + 1));
    else sound.stop();
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => (sound.playing ? sound.pause() : at >= 0 ? sound.resume() : go(0))}>
          {sound.playing ? <Pause /> : <Play />} {sound.playing ? 'Dừng' : at >= 0 ? 'Nghe tiếp' : 'Nghe liền cả bài'}
        </Button>
        <Button variant="ghost" onClick={sound.toggleSlow} aria-pressed={sound.slow} className={cn(sound.slow && 'bg-accent text-primary')}>
          <Turtle /> Chậm hơn
        </Button>
        <Button variant="ghost" onClick={() => setWords(!words)}>
          {words ? 'Ẩn lời thoại' : 'Hiện lời thoại'}
        </Button>
      </div>
      {words && segments.map((s, n) => <Script key={s.id} segment={s} line={at === n ? sound.line : -1} onLine={(i) => go(n, i)} />)}
    </div>
  );
}
