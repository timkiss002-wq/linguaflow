import { CheckCircle2, Clock, Lightbulb, PenLine, RotateCcw, Send, Timer, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Annotated } from '@/features/hsk/Annotated';
import { HskkHint } from '@/features/hsk/HskkHint';
import { useSaveHskkAnswer } from '@/features/hsk/api';
import { useSpeech } from '@/features/audio/useSpeech';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { toUserMessage } from '@/lib/errors';
import { clock, HINT_SECONDS, hanCount, mmss, promptById, TARGET_CHARS, TOTAL_SECONDS, WRITE_SECONDS, type HskkPrompt } from '@/lib/hsk/hskk';
import { cn } from '@/lib/utils';

/** A running attempt survives a reload: start time and text are kept in this browser until saved. */
interface Running {
  promptId: string;
  startedAt: number;
  text: string;
  /** finished early (seconds of typing used) */
  stoppedAt?: number;
}
const KEY = 'hskk:running';
const readRunning = (): Running | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Running | null;
  } catch {
    return null;
  }
};
const writeRunning = (r: Running | null) => {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
};

export default function HskkRoomPage() {
  const { promptId = '' } = useParams();
  const prompt = promptById(promptId);
  if (!prompt) return <Navigate to="/zh/hskk" replace />;
  return <Room key={prompt.id} prompt={prompt} />;
}

function Room({ prompt }: { prompt: HskkPrompt }) {
  const [run, setRun] = useState<Running | null>(() => {
    const r = readRunning();
    return r?.promptId === prompt.id ? r : null;
  });
  const [now, setNow] = useState(() => Date.now());
  const [saved, setSaved] = useState(false);
  const save = useSaveHskkAnswer();
  const speech = useSpeech('zh');
  const area = useRef<HTMLTextAreaElement>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    if (!run || saved) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [run, saved]);

  const c = run ? (run.stoppedAt ? { phase: 'done' as const, left: 0, total: 0 } : clock(run.startedAt, now)) : null;

  useEffect(() => {
    if (c?.phase === 'write') area.current?.focus();
  }, [c?.phase]);

  const doSave = (r: Running) => {
    if (savingRef.current) return;
    savingRef.current = true;
    const end = r.stoppedAt ?? r.startedAt + TOTAL_SECONDS * 1000;
    const used = Math.round(Math.min(WRITE_SECONDS, Math.max(0, (end - r.startedAt) / 1000 - HINT_SECONDS)));
    save.mutate(
      { prompt_id: prompt.id, content: r.text.slice(0, 5000), write_seconds: used },
      {
        onSuccess: () => {
          setSaved(true);
          writeRunning(null);
        },
        onError: (e) => {
          savingRef.current = false;
          toast.error(`Chưa lưu được: ${toUserMessage(e)}. Bài vẫn được giữ trên máy này — bấm “Lưu lại”.`);
        },
      },
    );
  };

  // time is up (or finished early): save once
  useEffect(() => {
    if (run && c?.phase === 'done' && !saved) doSave(run);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.phase]);

  const update = (patch: Partial<Running>) => {
    setRun((r) => {
      const next = r ? { ...r, ...patch } : r;
      writeRunning(next);
      return next;
    });
  };

  const start = () => {
    const r = { promptId: prompt.id, startedAt: Date.now(), text: '' };
    writeRunning(r);
    setNow(r.startedAt);
    setRun(r);
    void speech.play('q', prompt.q, 0.8);
  };

  const question = (
    <div className="space-y-2 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        HSKK · HSK{prompt.level} · {prompt.topic}
      </p>
      <p className="text-2xl font-semibold leading-relaxed sm:text-3xl" lang="zh">
        <Annotated text={prompt.q} notes={prompt.qNotes} />
        <button type="button" className="ml-2 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => speech.play('q', prompt.q, 0.8)} aria-label="Nghe đề">
          <Volume2 className="size-5" />
        </button>
      </p>
      <p className="text-muted-foreground">{prompt.qvi}</p>
    </div>
  );

  if (!run) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Card className="space-y-4 p-6 sm:p-8">
          <h1 className="text-xl font-semibold">Luyện nói HSKK · {prompt.topic}</h1>
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" /> <span><b>1 phút đầu:</b> đọc đề cùng gợi ý cách triển khai, ý tưởng và từ nên dùng.</span>
            </li>
            <li className="flex gap-2">
              <PenLine className="mt-0.5 size-4 shrink-0 text-primary" /> <span><b>7 phút sau:</b> gợi ý ẩn đi, gõ bằng chữ Hán những gì bạn sẽ nói (khoảng {TARGET_CHARS[0]}–{TARGET_CHARS[1]} chữ = 1 phút nói).</span>
            </li>
            <li className="flex gap-2">
              <Timer className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> <span>Hết 8 phút bài tự lưu. Không chấm điểm, không cần micro.</span>
            </li>
          </ul>
          <p className="text-sm text-muted-foreground">Đề hiện khi bấm bắt đầu.</p>
          <Button size="lg" onClick={start} autoFocus>
            <Clock /> Bắt đầu 8 phút
          </Button>
        </Card>
      </div>
    );
  }

  if (c!.phase === 'done') {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="text-center">
          {saved ? <CheckCircle2 className="mx-auto size-10 text-success" /> : <Clock className="mx-auto size-10 text-muted-foreground" />}
          <h1 className="mt-2 text-2xl font-semibold">{saved ? 'Đã lưu bài' : save.isPending ? 'Đang lưu…' : 'Chưa lưu được'}</h1>
          <p className="text-muted-foreground">{hanCount(run.text)} chữ Hán</p>
        </div>
        <Card className="space-y-4 p-6">
          {question}
          <div className="whitespace-pre-wrap rounded-xl bg-muted/50 p-4 text-lg leading-relaxed" lang="zh" data-testid="hskk-saved">
            {run.text || <span className="text-muted-foreground">(trống)</span>}
          </div>
        </Card>
        <details className="rounded-xl border bg-card p-4">
          <summary className="cursor-pointer text-sm font-medium">Xem lại gợi ý</summary>
          <div className="pt-4">
            <HskkHint prompt={prompt} />
          </div>
        </details>
        <div className="flex justify-center gap-2">
          {!saved && !save.isPending && (
            <Button onClick={() => doSave(run)}>
              <RotateCcw /> Lưu lại
            </Button>
          )}
          <Button asChild variant={saved ? 'default' : 'outline'}>
            <Link to="/zh/hskk">Về danh sách đề</Link>
          </Button>
        </div>
      </div>
    );
  }

  const phase = c!.phase;
  const n = hanCount(run.text);
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-4">
        <span className={cn('rounded-full px-3 py-1 text-sm font-semibold', phase === 'hint' ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200' : 'bg-primary/10 text-primary')}>
          {phase === 'hint' ? `Gợi ý · còn ${mmss(c!.left)}` : `Gõ bài · còn ${mmss(c!.left)}`}
        </span>
        <span className="tabular-nums text-sm text-muted-foreground" data-testid="hskk-total">
          Tổng còn {mmss(c!.total)} / 8:00
        </span>
      </div>
      <Progress value={((TOTAL_SECONDS - c!.total) / TOTAL_SECONDS) * 100} label="Thời gian" />
      <Card className="space-y-5 p-6 sm:p-8" data-phase={phase}>
        {question}
        {phase === 'hint' ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-500/5" data-testid="hskk-hint">
            <HskkHint prompt={prompt} />
            <p className="mt-4 text-center text-xs text-muted-foreground">Gợi ý sẽ ẩn sau {c!.left} giây, rồi bạn có 7 phút để gõ.</p>
          </div>
        ) : (
          <div className="space-y-2">
            <Textarea
              ref={area}
              value={run.text}
              onChange={(e) => update({ text: e.target.value })}
              lang="zh"
              rows={10}
              maxLength={5000}
              className="text-lg leading-relaxed"
              placeholder="Gõ bằng chữ Hán những gì bạn sẽ nói…"
              aria-label="Bài nói (gõ)"
            />
            <div className="flex items-center justify-between text-sm">
              <span className={cn('tabular-nums', n >= TARGET_CHARS[0] ? 'text-success' : 'text-muted-foreground')}>
                {n} chữ Hán · mục tiêu {TARGET_CHARS[0]}–{TARGET_CHARS[1]}
              </span>
              <Button variant="outline" size="sm" onClick={() => update({ stoppedAt: Date.now() })} disabled={!run.text.trim()}>
                <Send /> Nộp sớm
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
