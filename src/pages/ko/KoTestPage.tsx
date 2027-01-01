import { ArrowLeft, ArrowRight, Check, Play, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useKoParts } from '@/features/ko/api';
import { useKoExtra, useSaveKoExtra } from '@/features/ko/extra';
import { shuffle } from '@/lib/hsk/session';
import { PARTS } from '@/lib/ko/course';
import { levelFor, SESSIONS_PER_TEST, TASKS, testByN, withTest, type KoTest, type TestItem } from '@/lib/ko/extra';
import { cn } from '@/lib/utils';

/** /ko/de-thi/:n — one practice paper: no marking until it is handed in, then every question with its explanation. */
export default function KoTestPage() {
  const test = testByN(Number(useParams().n));
  const parts = useKoParts();
  const extra = useKoExtra();
  if (!test) return <Navigate to="/ko/de-thi" replace />;
  if (parts.error) return <ErrorState error={parts.error} onRetry={() => void parts.refetch()} />;
  if (!parts.data) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  const done = new Set(parts.data.map((p) => `${p.lesson}:${p.part}`));
  const open = Array.from({ length: SESSIONS_PER_TEST }, (_, i) => test.n * SESSIONS_PER_TEST - i).every((l) => PARTS.every((p) => done.has(`${l}:${p.id}`)));
  if (!open && !extra.tests[test.n]) return <Navigate to="/ko/de-thi" replace />;
  return <Paper key={test.n} test={test} />;
}

/** "가: 안녕?" → who speaks and what is said */
const lineOf = (t: string) => {
  const m = /^([가나]): (.+)$/.exec(t);
  return m ? { who: m[1]!, say: m[2]! } : { who: '', say: t };
};

function Paper({ test }: { test: KoTest }) {
  const save = useSaveKoExtra();
  const [seed] = useState(() => Date.now() % 100_000);
  const [items] = useState(() => test.items.map((it, i) => ({ ...it, shown: shuffle(it.options, seed + i) })));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [done, setDone] = useState(false);
  const sound = useReader();
  const it = items[at]!;
  const last = at === items.length - 1;
  const left = items.length - Object.keys(picked).length;
  const score = items.filter((x, i) => picked[i] === x.options[0]).length;
  const go = (i: number) => {
    sound.stop();
    setAt(i);
  };

  useEffect(() => {
    if (!done && it.part === 'listen') void sound.read(it.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, done]);
  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      const o = it.shown[Number(e.key) - 1];
      if (o) setPicked((p) => ({ ...p, [at]: o }));
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && picked[at] && !last) go(at + 1);
      else if (e.key.toLowerCase() === 'r' && it.part === 'listen') void sound.read(it.text);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const hand = () => {
    sound.stop();
    setDone(true);
    save((x) => withTest(x, test.n, score, items.length, new Date().toISOString()));
    window.scrollTo?.({ top: 0 });
  };

  if (done) {
    const level = levelFor(score, items.length);
    const part = (p: TestItem['part']) => `${items.filter((x, i) => x.part === p && picked[i] === x.options[0]).length}/${items.filter((x) => x.part === p).length}`;
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Card className="space-y-3 rounded-2xl p-6 text-center">
          <p className="text-4xl font-bold tabular-nums">
            {score}/{items.length}
          </p>
          <p className="text-muted-foreground">
            Nghe {part('listen')} · Đọc {part('read')}. {level ? `Đạt tỉ lệ điểm của cấp ${level}. Đề này chỉ dùng từ tới buổi ${test.n * SESSIONS_PER_TEST}, nên dễ hơn đề thật.` : 'Chưa tới mức cấp 1. Xem lại câu sai bên dưới rồi làm lại.'}
          </p>
          <div className="flex justify-center gap-2">
            <Button asChild variant="outline">
              <Link to="/ko/de-thi">Danh sách đề</Link>
            </Button>
            <Button
              onClick={() => {
                setPicked({});
                setAt(0);
                setDone(false);
              }}
            >
              Làm lại
            </Button>
          </div>
        </Card>
        {sound.error && <SpeechErrorNotice error={sound.error} language="ko" />}
        <ol className="space-y-3">
          {items.map((x, i) => {
            const ok = picked[i] === x.options[0];
            return (
              <li key={i} className={cn('space-y-2 rounded-xl border bg-card p-4', !ok && 'border-destructive/40')}>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  {ok ? <Check className="size-4 text-success" aria-label="Đúng" /> : <X className="size-4 text-destructive" aria-label="Sai" />} Câu {i + 1} · {x.part === 'listen' ? 'Nghe' : 'Đọc'} · {TASKS[x.kind]}
                  {x.part === 'listen' && (
                    <button type="button" onClick={() => void sound.read(x.text)} className="ml-auto hover:text-primary" aria-label="Nghe lại câu này">
                      <Play className="size-4" />
                    </button>
                  )}
                </p>
                <Lines text={x.text} />
                <p lang="ko">
                  {!ok && <s className="mr-2 text-destructive">{picked[i] ?? 'Bỏ trống'}</s>}
                  <b>{x.options[0]}</b>
                </p>
                <p className="text-sm text-muted-foreground">{x.why}</p>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="ko-test">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">Đề {test.n}</span>
        <Progress value={((items.length - left) / items.length) * 100} className="h-1.5 flex-1" />
        <span className="tabular-nums">
          Câu {at + 1}/{items.length}
        </span>
      </div>
      {sound.error && <SpeechErrorNotice error={sound.error} language="ko" />}
      <Card className="space-y-4 rounded-2xl p-5 sm:p-6">
        <p className="text-sm text-muted-foreground">
          {it.part === 'listen' ? 'Nghe' : 'Đọc'} · {TASKS[it.kind]}
        </p>
        {it.part === 'listen' ? (
          <Button variant="outline" onClick={() => (sound.playing ? sound.stop() : void sound.read(it.text))}>
            {sound.playing ? <Square /> : <Play />} {sound.playing ? 'Dừng' : 'Nghe lại (R)'}
          </Button>
        ) : (
          <Lines text={it.text} big />
        )}
        {it.part === 'listen' && sound.error && <Lines text={it.text} big />}
        <div className="grid gap-2 sm:grid-cols-2">
          {it.shown.map((o, k) => (
            <button key={o} type="button" aria-pressed={picked[at] === o} onClick={() => setPicked((p) => ({ ...p, [at]: o }))} className={cn('flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left text-lg hover:border-primary/50', picked[at] === o && 'border-primary bg-primary/10 font-medium')} lang="ko">
              <span className="text-xs tabular-nums text-muted-foreground">{k + 1}</span> {o}
            </button>
          ))}
        </div>
      </Card>
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" disabled={at === 0} onClick={() => go(at - 1)}>
          <ArrowLeft /> Câu trước
        </Button>
        {last ? (
          <Button onClick={hand} variant={left ? 'outline' : 'default'}>
            Nộp bài{left > 0 && ` (còn ${left} câu trống)`}
          </Button>
        ) : (
          <Button onClick={() => go(at + 1)}>
            Câu sau <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  );
}

function Lines({ text, big = false }: { text: string[]; big?: boolean }) {
  return (
    <div className={cn('space-y-1 rounded-xl bg-muted/50 p-3', big && 'text-xl leading-relaxed')} lang="ko">
      {text.map((t) => (
        <p key={t}>{t}</p>
      ))}
    </div>
  );
}

/** Reads a dialogue line by line, one voice a little higher than the other. */
function useReader() {
  const a = useSpeech('ko', { pitch: 0.85 });
  const b = useSpeech('ko', { pitch: 1.2 });
  const turn = useRef(0);
  const [playing, setPlaying] = useState(false);
  const stop = () => {
    turn.current++;
    setPlaying(false);
    a.stop();
    b.stop();
  };
  const read = async (text: string[]) => {
    stop();
    const mine = turn.current;
    setPlaying(true);
    for (const t of text) {
      const { who, say } = lineOf(t);
      await (who === '나' ? b : a).play(`test:${t}`, say, 0.85);
      if (turn.current !== mine) return;
    }
    setPlaying(false);
  };
  // leaving the page stops the reading
  useEffect(() => () => void turn.current++, []);
  return { read, stop, playing, error: a.error ?? b.error };
}
