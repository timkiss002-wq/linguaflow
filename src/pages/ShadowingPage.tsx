import { ArrowLeft, ArrowRight, CheckCircle2, Eye, Mic, Play, RotateCcw, SkipForward, Square, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useRecorder } from '@/features/shadowing/useRecorder';
import { playLoud } from '@/lib/audio/playLoud';
import { savePractice } from '@/lib/practice/results';
import { dayByDate, formatDay } from '@/lib/roadmap/plan';
import { check, lineByKey, PASS_LINE, RATE, readRun, record, setFor, writeRun, type Checked, type DayRun } from '@/lib/shadowing';
import { cn } from '@/lib/utils';

/**
 * /noi-lai/:date — listen and repeat 30 sentences. No script: listen (0.8×), say it back, then the sentence appears
 * with each word green (said) or red (missed). Under 50 % → say it again; "Bỏ qua" when it won't come out.
 */
export default function ShadowingPage() {
  const { date = '' } = useParams();
  const day = dayByDate(date);
  const keys = useMemo(() => (day ? setFor(date) : []), [day, date]);
  const [run, setRun] = useState<DayRun>(() => readRun(date));
  const taskId = `${date}:shadowing`;
  const left = keys.filter((k) => !run.done.includes(k));
  const finished = keys.length > 0 && left.length === 0;

  useEffect(() => {
    if (!finished) return;
    const passedFirst = keys.filter((k) => (run.first[k] ?? 0) >= PASS_LINE).length;
    savePractice(taskId, passedFirst, keys.length, true);
  }, [finished, keys, run, taskId]);

  if (!day) return <p className="text-sm text-muted-foreground">Ngày này không có trong lộ trình.</p>;

  const finish = (key: string, firstScore: number | null, skipped: boolean, score: number) => {
    // what counts is the first try; skipped without a first try = -1
    const first = firstScore ?? (skipped ? -1 : score);
    setRun((r) => {
      const next: DayRun = { first: { ...r.first, [key]: first }, done: [...r.done, key] };
      writeRun(date, next);
      return next;
    });
    record(key, date, Math.max(0, first), skipped);
  };

  const back = (
    <Button variant="ghost" size="sm" asChild className="-ml-2">
      <Link to="/dashboard">
        <ArrowLeft /> Hôm nay
      </Link>
    </Button>
  );

  if (finished) {
    const scores = keys.map((k) => run.first[k] ?? -1);
    const firstOk = scores.filter((s) => s >= PASS_LINE).length;
    const skipped = scores.filter((s) => s < 0).length;
    const avg = Math.round((scores.filter((s) => s >= 0).reduce((a, b) => a + b, 0) / Math.max(1, scores.filter((s) => s >= 0).length)) * 100);
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {back}
        <div className="text-center">
          <CheckCircle2 className="mx-auto size-10 text-success" />
          <h1 className="mt-2 text-2xl font-semibold">Xong 30 câu nghe – nói lại</h1>
          <p className="text-muted-foreground">
            Đạt ngay lần đầu {firstOk}/{keys.length} câu · điểm trung bình lần đầu {avg}% {skipped ? `· bỏ qua ${skipped} câu (sẽ quay lại các ngày sau)` : ''}
          </p>
        </div>
        <Card className="divide-y p-0">
          {keys.map((k) => {
            const l = lineByKey(k)!;
            const s = run.first[k] ?? -1;
            return (
              <div key={k} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className={cn('w-14 shrink-0 text-right font-semibold tabular-nums', s < 0 ? 'text-muted-foreground' : s >= 0.8 ? 'text-success' : s >= PASS_LINE ? 'text-warning' : 'text-destructive')}>{s < 0 ? 'bỏ qua' : `${Math.round(s * 100)}%`}</span>
                <span className="min-w-0">
                  <span className="block">{l.text}</span>
                  <span className="block text-xs text-muted-foreground">{l.vi}</span>
                </span>
              </div>
            );
          })}
        </Card>
      </div>
    );
  }

  const key = left[0]!;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {back}
      <div>
        <h1 className="text-xl font-semibold">Nghe – nói lại · {formatDay(date)}</h1>
        <p className="text-sm text-muted-foreground">Nghe câu (tốc độ 0,8×), nói lại y như vậy. Đúng từ 50% số từ trở lên thì qua câu; chưa đạt thì nói lại. Không có chữ — nói xong mới hiện đáp án.</p>
      </div>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="tabular-nums">
          {run.done.length + 1}/{keys.length}
        </span>
        <Progress className="flex-1" value={(run.done.length / keys.length) * 100} label="Tiến độ" />
      </div>
      <Sentence key={key} lineKey={key} onDone={(first, skipped, score) => finish(key, first, skipped, score)} />
    </div>
  );
}

function Sentence({ lineKey: k, onDone }: { lineKey: string; onDone: (first: number | null, skipped: boolean, score: number) => void }) {
  const line = lineByKey(k)!;
  const speech = useSpeech('en');
  const mic = useRecorder('en-US');
  const [shown, setShown] = useState(false);
  const [result, setResult] = useState<Checked | null>(null);
  const [self, setSelf] = useState<boolean | null>(null);
  const first = useRef<number | null>(null);
  const tries = useRef(0);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const play = () => void speech.play(`sh:${k}`, line.text, RATE);

  useEffect(() => {
    play();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per sentence
  }, []);

  // score once recognition finishes
  useEffect(() => {
    if (mic.state !== 'done' || !mic.supported) return;
    const r = check(line, mic.heard);
    tries.current += 1;
    if (first.current === null) first.current = r.score;
    setResult(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic.state]);

  const passed = mic.supported ? Boolean(result && result.score >= PASS_LINE) : self === true;
  useEffect(() => {
    if (passed) setTimeout(() => nextBtn.current?.focus(), 30);
  }, [passed]);

  const again = () => {
    setResult(null);
    setSelf(null);
    void mic.start();
  };
  const listening = mic.state === 'listening';

  // keys: Space = record / stop, R = replay, Enter = next when passed
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (listening) (mic.supported ? mic.stop : mic.stopManual)();
        else if (!passed) again();
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) play();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reveal = shown || Boolean(result) || self !== null;

  return (
    <Card className="space-y-5 p-6 sm:p-8" data-testid="shadow-card" data-state={mic.state}>
      {speech.error && <SpeechErrorNotice error={speech.error} language="en" />}
      {!mic.supported && (
        <Alert variant="info">
          <AlertDescription>Trình duyệt này chưa có nhận dạng giọng nói nên máy không chấm được. Bạn vẫn ghi âm, nghe lại rồi tự đánh giá. Dùng Chrome hoặc Edge để được chấm tự động.</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" size="lg" className="h-14 rounded-full px-6" onClick={play}>
          <Volume2 className="size-5" /> Nghe lại <span className="text-xs text-muted-foreground">(R)</span>
        </Button>
        {!reveal && (
          <Button variant="ghost" size="sm" onClick={() => setShown(true)}>
            <Eye /> Hiện câu (gợi ý)
          </Button>
        )}
      </div>

      {shown && !result && self === null && <p className="text-center text-lg text-muted-foreground">{line.text}</p>}

      <div className="flex flex-col items-center gap-2">
        {!passed && (
          <button
            type="button"
            onClick={listening ? (mic.supported ? mic.stop : mic.stopManual) : again}
            className={cn('flex size-20 items-center justify-center rounded-full text-white shadow-lg transition', listening ? 'animate-pulse bg-rose-600' : 'bg-primary hover:scale-105')}
            aria-label={listening ? 'Dừng ghi âm' : 'Bấm để nói'}
          >
            {listening ? <Square className="size-7" /> : <Mic className="size-8" />}
          </button>
        )}
        <p className="text-sm text-muted-foreground">
          {listening ? (mic.interim ? `“${mic.interim}”` : 'Đang nghe… nói xong máy tự dừng') : passed ? '' : tries.current ? 'Chưa đạt 50% — nghe lại rồi nói lại (Space)' : 'Bấm micro (hoặc Space) rồi nói lại câu vừa nghe'}
        </p>
        {listening && (
          <div className="flex w-48 items-center gap-2" aria-label="Mức âm lượng micro">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div className={cn('h-full rounded-full transition-[width] duration-75', mic.level > 0.15 ? 'bg-success' : 'bg-warning')} style={{ width: `${Math.round(mic.level * 100)}%` }} />
            </div>
          </div>
        )}
        {!listening && mic.state !== 'idle' && mic.peak > 0 && mic.peak < 0.15 && (
          <p className="max-w-md text-center text-xs text-warning">Giọng thu vào hơi nhỏ, máy có thể nghe sai. Không cần nói to hơn: đưa micro lại gần miệng (dùng tai nghe có mic là tốt nhất) hoặc tăng âm lượng micro trong Windows.</p>
        )}
        {mic.error && <p className="text-sm text-destructive">{mic.error}</p>}
      </div>

      {result && (
        <div className={cn('space-y-2 rounded-xl border p-4', result.score >= PASS_LINE ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-500/10' : 'border-rose-300 bg-rose-50 dark:bg-rose-500/10')} data-testid="shadow-result">
          <p className="flex items-baseline justify-between">
            <span className="font-semibold">{result.score >= PASS_LINE ? (result.score >= 0.9 ? 'Rất tốt!' : 'Đạt') : 'Chưa đạt'}</span>
            <span className="text-2xl font-bold tabular-nums">{Math.round(result.score * 100)}%</span>
          </p>
          <p className="text-lg leading-relaxed">
            {result.marks.map((m, i) => (
              <span key={i} className={cn('mr-1.5', m.ok ? 'text-emerald-700 dark:text-emerald-400' : 'font-semibold text-rose-600 underline decoration-wavy underline-offset-4')}>
                {m.word}
              </span>
            ))}
          </p>
          <p className="text-sm text-muted-foreground">{line.vi}</p>
          <p className="text-sm">
            <span className="text-muted-foreground">Máy nghe được:</span> “{mic.heard[0] ?? ''}”
          </p>
        </div>
      )}

      {!mic.supported && mic.state === 'done' && (
        <div className="space-y-3 rounded-xl border p-4">
          <p className="text-lg">{line.text}</p>
          <p className="text-sm text-muted-foreground">{line.vi}</p>
          {self === null && (
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  setSelf(true);
                  if (first.current === null) first.current = 1;
                }}
              >
                Tôi nói được
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setSelf(false);
                  if (first.current === null) first.current = 0;
                  tries.current += 1;
                }}
              >
                Chưa được
              </Button>
            </div>
          )}
        </div>
      )}

      {mic.audioUrl && !listening && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <Button variant="outline" size="sm" onClick={() => void playLoud(mic.audioUrl!)} title="Bản ghi được tự khuếch đại cho dễ nghe">
            <Play /> Nghe giọng mình
          </Button>
          <Button variant="outline" size="sm" onClick={play}>
            <Volume2 /> Nghe mẫu
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t pt-4">
        <Button variant="ghost" size="sm" onClick={() => onDone(first.current, true, 0)} title="Bỏ qua câu này — nó sẽ quay lại các ngày sau">
          <SkipForward /> Bỏ qua
        </Button>
        {passed ? (
          <Button ref={nextBtn} onClick={() => onDone(first.current, false, result?.score ?? 1)}>
            Câu tiếp <span className="text-xs opacity-75">(Enter)</span> <ArrowRight />
          </Button>
        ) : (
          (result || self === false) && (
            <Button variant="outline" onClick={again}>
              <RotateCcw /> Nói lại
            </Button>
          )
        )}
      </div>
    </Card>
  );
}
