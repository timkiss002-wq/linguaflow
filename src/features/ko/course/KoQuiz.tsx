import { ArrowRight, Check, Keyboard, RotateCcw, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { sameKo, type Question } from '@/lib/ko/course';
import { cn } from '@/lib/utils';
import { HangulKeyboard } from '../HangulKeyboard';

export interface QuizResult {
  /** wrong answers per question key (a key can repeat, e.g. a word asked three ways) */
  misses: Record<string, number>;
  /** every key that was asked */
  asked: string[];
  /** questions right on the first try */
  firstTry: number;
  total: number;
}

const realEnter = (e: ReactKeyboardEvent) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229;

/**
 * Runs a list of questions. A wrong answer is shown, then the question comes back at the end; a wrong typed word
 * has to be typed correctly once before going on. Keys: 1–4 choose, Enter next, R listen again.
 */
export function KoQuiz({ questions, onFinish }: { questions: Question[]; onFinish: (r: QuizResult) => void }) {
  const [queue, setQueue] = useState(() => questions.map((q, i) => ({ q, id: i })));
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [state, setState] = useState<{ ok: boolean; picked?: number } | null>(null);
  const [typed, setTyped] = useState('');
  const [copied, setCopied] = useState(false);
  const [chosen, setChosen] = useState<number[]>([]);
  const [kbd, setKbd] = useState(false);
  const speech = useSpeech('ko');
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const item = queue[pos];
  const q = item?.q;
  const finished = pos >= queue.length;

  const quiet = !!q && !state && (q.kind === 'tiles' || (q.kind === 'type' && !!q.quiet));

  const say = (text?: string, rate = 0.8) => text && void speech.play(`ko:${text}`, text, rate);

  useEffect(() => {
    if (!q) return;
    if (!quiet) say(q.say);
    setTimeout(() => input.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);

  useEffect(() => {
    if (finished) onFinish({ misses, asked: [...new Set(questions.map((x) => x.key))], firstTry: questions.length - missed.size, total: questions.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const judge = (ok: boolean, picked?: number) => {
    if (!q || !item) return;
    setState({ ok, picked });
    if (!ok) {
      setMissed((s) => new Set(s).add(item.id));
      setMisses((m) => ({ ...m, [q.key]: (m[q.key] ?? 0) + 1 }));
      setQueue((qq) => [...qq, item]);
    }
    if (q.kind !== 'choice' || q.say) say(q.say);
    setTimeout(() => nextBtn.current?.focus(), 30);
  };
  const next = () => {
    setPos((p) => p + 1);
    setState(null);
    setTyped('');
    setCopied(false);
    setChosen([]);
  };
  const ready = state && (state.ok || q?.kind !== 'type' || copied);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.target instanceof HTMLInputElement) return;
      if (q.kind === 'choice' && !state && /^[1-4]$/.test(e.key)) {
        const k = Number(e.key) - 1;
        if (k < q.options.length) judge(k === q.answer, k);
      } else if ((e.key === 'r' || e.key === 'R') && !quiet) say(q.say);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished || !q) return null;
  const reveal = q.kind === 'tiles' ? q.answer.join(' ') : q.reveal;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Progress value={(pos / queue.length) * 100} className="h-1.5 flex-1" />
        <span className="tabular-nums">
          {Math.min(pos + 1, queue.length)}/{queue.length}
        </span>
      </div>
      {speech.error && <SpeechErrorNotice error={speech.error} language="ko" />}
      <Card className="space-y-5 p-6">
        <div className="space-y-2 text-center">
          {q.kind === 'choice' && !q.hideText && (
            <p className={cn('font-semibold', q.promptLang === 'ko' ? 'text-3xl' : 'text-2xl')} lang={q.promptLang}>
              {q.prompt}
            </p>
          )}
          {q.kind === 'choice' && q.hideText && <p className="text-sm text-muted-foreground">{q.prompt}</p>}
          {q.kind === 'choice' && q.hideText && speech.error && <p className="text-2xl font-semibold">{q.optionsLang === 'ko' ? q.reveal?.split(' — ')[1] : q.reveal?.split(' — ')[0]}</p>}
          {q.kind === 'choice' && q.note && <p className="text-sm text-muted-foreground">{q.note}</p>}
          {q.kind === 'type' && (
            <>
              <p className="text-sm text-muted-foreground">Gõ từ tiếng Hàn</p>
              <p className="text-2xl font-semibold">{q.prompt}</p>
            </>
          )}
          {q.kind === 'tiles' && (
            <>
              <p className="text-sm text-muted-foreground">Ghép câu tiếng Hàn</p>
              <p className="text-xl font-semibold">{q.prompt}</p>
            </>
          )}
          {q.say && !quiet && (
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
                className={cn(
                  'flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left hover:border-primary/50 disabled:cursor-default',
                  state && k === q.answer && 'border-success bg-success/10',
                  state && !state.ok && k === state.picked && 'border-destructive bg-destructive/10',
                )}
              >
                <span className="text-xs text-muted-foreground tabular-nums">{k + 1}</span>
                <span className={q.optionsLang === 'ko' ? 'text-xl' : ''} lang={q.optionsLang}>
                  {o}
                </span>
              </button>
            ))}
          </div>
        )}

        {q.kind === 'type' && (
          <div className="space-y-2">
            <Input
              ref={input}
              lang="ko"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (!realEnter(e)) return;
                e.preventDefault();
                if (!state) judge(sameKo(typed, q.answer));
                else if (!state.ok && !copied && sameKo(typed, q.answer)) setCopied(true);
                else if (ready) next();
              }}
              placeholder={state && !state.ok ? 'Gõ lại từ đúng… (Enter)' : 'Gõ bằng bàn phím Hàn… (Enter)'}
              className="h-12 text-center text-2xl"
              autoComplete="off"
              aria-label="Từ tiếng Hàn"
            />
            <button type="button" onClick={() => setKbd((k) => !k)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              <Keyboard className="size-3.5" aria-hidden /> {kbd ? 'Ẩn' : 'Hiện'} bàn phím trên màn hình
            </button>
            {kbd && <HangulKeyboard value={typed} onChange={setTyped} />}
            {!state && (
              <Button className="w-full" disabled={!typed.trim()} onClick={() => judge(sameKo(typed, q.answer))}>
                Kiểm tra
              </Button>
            )}
            {state && !state.ok && !copied && (
              <Button className="w-full" variant="outline" disabled={!sameKo(typed, q.answer)} onClick={() => setCopied(true)}>
                Đã gõ lại đúng
              </Button>
            )}
          </div>
        )}

        {q.kind === 'tiles' && (
          <div className="space-y-3">
            <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed p-2" aria-label="Câu đang ghép">
              {chosen.map((t, k) => (
                <button key={k} type="button" disabled={!!state} onClick={() => setChosen((c) => c.filter((_, j) => j !== k))} className="rounded-lg border bg-primary/10 px-3 py-1.5 text-lg" lang="ko">
                  {q.tiles[t]}
                </button>
              ))}
              {!chosen.length && <span className="px-2 text-sm text-muted-foreground">Bấm các thẻ theo đúng thứ tự</span>}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {q.tiles.map((t, k) => (
                <button
                  key={k}
                  type="button"
                  disabled={!!state || chosen.includes(k)}
                  onClick={() => setChosen((c) => [...c, k])}
                  className="rounded-lg border bg-card px-3 py-1.5 text-lg shadow-sm hover:border-primary/50 disabled:opacity-30"
                  lang="ko"
                >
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
              {state.ok ? 'Đúng!' : q.kind === 'type' ? 'Chưa đúng — gõ lại từ đúng rồi đi tiếp' : 'Chưa đúng — câu này sẽ hỏi lại ở cuối'}
            </p>
            {reveal && (
              <p className="text-lg" lang="ko">
                {reveal}
              </p>
            )}
            {'example' in q && q.example && (
              <button type="button" onClick={() => say(q.example!.ko)} className="block text-left text-sm" aria-label={`Nghe câu ${q.example.ko}`}>
                <span className="block text-base" lang="ko">
                  <Volume2 className="mr-1 inline size-3.5 text-muted-foreground" aria-hidden />
                  {q.example.ko}
                </span>
                <span className="text-muted-foreground">{q.example.vi}</span>
              </button>
            )}
            {ready && (
              <Button ref={nextBtn} onClick={next} className="w-full">
                Tiếp <ArrowRight />
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
