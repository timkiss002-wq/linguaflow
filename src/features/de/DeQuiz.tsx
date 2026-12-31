import { ArrowRight, Check, RotateCcw, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { markTyped, type Question } from '@/lib/de/course';
import { cn } from '@/lib/utils';

export interface QuizResult {
  /** wrong answers per question key (a word is asked three ways under one key) */
  misses: Record<string, number>;
  /** every key that was asked */
  asked: string[];
  /** questions right at the first try */
  firstTry: number;
  total: number;
}

const UMLAUTS = ['ä', 'ö', 'ü', 'ß'];

/**
 * Runs a list of questions. A missed one is shown and comes back at the end; a mistyped word has to be typed right once
 * before going on. Keys: 1–4 choose, Enter checks and goes on, R listens again.
 */
export function DeQuiz({ questions, onFinish }: { questions: Question[]; onFinish: (r: QuizResult) => void }) {
  const [queue, setQueue] = useState(() => questions.map((q, id) => ({ q, id })));
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [state, setState] = useState<{ ok: boolean; picked?: number; note?: string } | null>(null);
  const [typed, setTyped] = useState('');
  const [copied, setCopied] = useState(false);
  const [chosen, setChosen] = useState<number[]>([]);
  const speech = useSpeech('de');
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const item = queue[pos];
  const q = item?.q;
  const finished = pos >= queue.length;
  const say = (text?: string) => text && void speech.play(`de:${text}`, text, 0.85);

  useEffect(() => {
    if (q?.kind === 'choice') say(q.say);
    setTimeout(() => input.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);
  useEffect(() => {
    if (finished) onFinish({ misses, asked: [...new Set(questions.map((x) => x.key))], firstTry: questions.length - missed.size, total: questions.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const judge = (ok: boolean, picked?: number, note?: string) => {
    if (!q || !item || state) return;
    setState({ ok, picked, note });
    if (!ok) {
      setMissed((s) => new Set(s).add(item.id));
      setMisses((m) => ({ ...m, [q.key]: (m[q.key] ?? 0) + 1 }));
      setQueue((all) => [...all, item]);
      if (q.kind === 'type') setTyped('');
    }
    if (q.kind === 'choice') say(q.say ?? (q.optionsLang === 'de' ? q.reveal?.split(' · ')[0] : undefined));
    else say(q.say);
    if (ok || q.kind !== 'type') setTimeout(() => nextBtn.current?.focus(), 30);
    else setTimeout(() => input.current?.focus(), 30);
  };
  const next = () => {
    setPos((p) => p + 1);
    setState(null);
    setTyped('');
    setCopied(false);
    setChosen([]);
  };
  const checkTyped = () => {
    if (q?.kind !== 'type' || !typed.trim()) return;
    const r = markTyped(q.answer, typed);
    if (!state) judge(r.ok, undefined, r.note);
    else if (!state.ok && r.ok) {
      setCopied(true);
      setTimeout(() => nextBtn.current?.focus(), 30);
    }
  };
  const ready = state && (state.ok || q?.kind !== 'type' || copied);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey) return;
      const k = Number(e.key) - 1;
      if (q.kind === 'choice' && !state && k >= 0 && k < q.options.length) judge(k === q.answer, k);
      else if (e.key.toLowerCase() === 'r' && (q.kind === 'choice' || state)) say(q.say);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished || !q) return null;
  // no German voice on this device: a listening question shows in writing what cannot be heard, so it can still be answered
  const [spoken, meaning] = q.kind === 'choice' && !q.prompt && speech.error ? (q.reveal ?? '').split(' = ') : [];
  const unheard = spoken && meaning && q.kind === 'choice' ? (q.optionsLang === 'de' ? { text: meaning, lang: 'vi' } : { text: spoken, lang: 'de' }) : null;
  const canHear = q.kind === 'choice' ? !!q.say : !!state;
  return (
    <div className="space-y-4" data-testid="de-quiz">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Progress value={(pos / queue.length) * 100} className="h-1.5 flex-1" />
        <span className="tabular-nums">
          {pos + 1}/{queue.length}
        </span>
      </div>
      {speech.error && <SpeechErrorNotice error={speech.error} language="de" />}
      <Card className="space-y-5 rounded-2xl p-5 sm:p-6" data-kind={q.kind}>
        <div className="space-y-2 text-center">
          <p className="text-sm text-muted-foreground">
            {q.kind === 'choice' ? q.task : q.kind === 'type' ? 'Gõ từ tiếng Đức' : q.kind === 'tiles' ? 'Ghép câu tiếng Đức' : 'Câu này có một chỗ sai. Bấm vào chỗ đó.'}
          </p>
          {'pic' in q && q.pic && (
            <p className="text-5xl" aria-hidden>
              {q.pic}
            </p>
          )}
          {'prompt' in q && q.prompt && (
            <p className={cn('font-bold', q.kind === 'choice' && q.promptLang === 'de' ? 'text-3xl' : 'text-2xl')} lang={q.kind === 'choice' ? q.promptLang : 'vi'}>
              {q.prompt}
            </p>
          )}
          {unheard && (
            <p className="text-2xl font-bold" lang={unheard.lang}>
              {unheard.text}
            </p>
          )}
          {q.kind === 'choice' && q.note && <p className="text-muted-foreground">{q.note}</p>}
          {q.kind === 'mistake' && <p className="text-muted-foreground">Ý muốn nói: {q.vi}</p>}
          {canHear && (
            <Button variant="outline" size="sm" onClick={() => say(q.say)}>
              <Volume2 /> Nghe lại (R)
            </Button>
          )}
        </div>

        {q.kind === 'choice' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o, k) => (
              <button
                key={k}
                type="button"
                disabled={!!state}
                onClick={() => judge(k === q.answer, k)}
                lang={q.optionsLang}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-xl border bg-card px-4 py-2 text-left transition-colors',
                  !state && 'hover:border-primary/60 hover:bg-accent',
                  state && k === q.answer && 'border-success bg-success/10 font-semibold',
                  state && state.picked === k && k !== q.answer && 'border-destructive bg-destructive/10',
                )}
              >
                <span className="text-xs tabular-nums text-muted-foreground">{k + 1}</span> {o}
              </button>
            ))}
          </div>
        )}

        {q.kind === 'mistake' && (
          <div className="flex flex-wrap justify-center gap-2" lang="de">
            {q.pieces.map((p, k) => (
              <button
                key={k}
                type="button"
                disabled={!!state}
                onClick={() => judge(k === q.answer, k)}
                className={cn(
                  'rounded-lg border bg-card px-3 py-2 text-xl transition-colors',
                  !state && 'hover:border-primary/60 hover:bg-accent',
                  state && k === q.answer && 'border-success bg-success/10',
                  state && state.picked === k && k !== q.answer && 'border-destructive bg-destructive/10',
                )}
              >
                {state && k === q.answer ? (
                  <>
                    <s className="text-destructive">{p}</s> <b>{q.right}</b>
                  </>
                ) : (
                  p
                )}
              </button>
            ))}
          </div>
        )}

        {q.kind === 'type' && (
          <div className="mx-auto max-w-md space-y-2">
            <Input
              ref={input}
              lang="de"
              value={typed}
              disabled={!!ready}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                checkTyped();
              }}
              placeholder={state && !state.ok ? 'Gõ lại từ đúng… (Enter)' : 'Gõ rồi Enter'}
              className="h-12 text-center text-xl"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Từ tiếng Đức"
            />
            <div className="flex items-center justify-center gap-1.5">
              {UMLAUTS.map((u) => (
                <button
                  key={u}
                  type="button"
                  disabled={!!ready}
                  onClick={() => {
                    setTyped((t) => t + u);
                    input.current?.focus();
                  }}
                  className="size-9 rounded-md border bg-card text-lg hover:bg-accent"
                >
                  {u}
                </button>
              ))}
              <span className="ml-1 text-xs text-muted-foreground">hoặc gõ ae, oe, ue, ss</span>
            </div>
            {q.hint && !state && <p className="text-center text-xs text-muted-foreground">{q.hint}</p>}
            {!ready && (
              <Button className="w-full" variant={state ? 'outline' : 'default'} disabled={!typed.trim()} onClick={checkTyped}>
                Kiểm tra
              </Button>
            )}
            {!state && (
              <button type="button" className="w-full text-sm text-muted-foreground underline-offset-2 hover:underline" onClick={() => judge(false)}>
                Chưa nhớ, xem đáp án
              </button>
            )}
          </div>
        )}

        {q.kind === 'tiles' && (
          <div className="space-y-3">
            <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed p-2" aria-label="Câu đang ghép" lang="de">
              {chosen.map((t) => (
                <button key={t} type="button" disabled={!!state} onClick={() => setChosen((c) => c.filter((x) => x !== t))} className="rounded-lg border bg-accent px-3 py-1.5 text-lg">
                  {q.tiles[t]}
                </button>
              ))}
              {!chosen.length && <span className="px-2 text-sm text-muted-foreground" lang="vi">Bấm các từ theo đúng thứ tự</span>}
            </div>
            <div className="flex flex-wrap justify-center gap-2" lang="de">
              {q.tiles.map((t, k) => (
                <button key={k} type="button" disabled={!!state || chosen.includes(k)} onClick={() => setChosen((c) => [...c, k])} className="rounded-lg border bg-card px-3 py-1.5 text-lg shadow-sm hover:border-primary/50 disabled:opacity-30">
                  {t}
                </button>
              ))}
            </div>
            {!state && (
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setChosen([])} disabled={!chosen.length}>
                  <RotateCcw /> Xếp lại
                </Button>
                <Button className="flex-1" disabled={chosen.length !== q.tiles.length} onClick={() => judge(chosen.map((k) => q.tiles[k]).join(' ') === q.answer.join(' '))}>
                  Kiểm tra
                </Button>
              </div>
            )}
          </div>
        )}

        {state && (
          <div className={cn('space-y-2 rounded-xl border p-4', state.ok ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5')} role="status">
            <p className="flex items-center gap-1.5 font-semibold">
              {state.ok ? <Check className="size-5 text-success" aria-hidden /> : <X className="size-5 text-destructive" aria-hidden />}
              {state.ok ? 'Đúng rồi' : q.kind === 'type' ? 'Gõ lại từ đúng rồi đi tiếp' : 'Chưa đúng, câu này sẽ hỏi lại ở cuối'}
            </p>
            <p className="text-lg" lang="de">
              {q.kind === 'tiles' ? q.answer.join(' ') : q.kind === 'mistake' ? q.say : q.reveal}
            </p>
            {state.note && <p className="text-sm">{state.note}</p>}
            {'why' in q && q.why && <p className="text-sm text-muted-foreground">Vì: {q.why}</p>}
            {ready && (
              <Button ref={nextBtn} onClick={next} className="w-full">
                Tiếp (Enter) <ArrowRight />
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
