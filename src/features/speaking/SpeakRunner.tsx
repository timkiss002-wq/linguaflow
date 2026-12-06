import { ArrowRight, CheckCircle2, Headphones, Lightbulb, Snail, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { DiffView } from '@/features/dictation/DiffView';
import type { CompareResult } from '@/lib/compare';
import { checkDictation, checkSpeakTranslation, dictationRate, type SpeakLine } from '@/lib/speaking';
import { hintFor } from '@/lib/writing-daily';

/**
 * Steps 2 and 3, one sentence at a time, like the vocabulary practice: the first answer is what counts; after a
 * mistake the sentence has to be typed correctly once before moving on.
 * listen: hear the sentence at 0.7 × the usual speed and type it · translate: write the Vietnamese line in English.
 */
export function SpeakRunner({
  lines,
  mode,
  onFinish,
  hint: hintMode = 'request',
}: {
  lines: SpeakLine[];
  mode: 'listen' | 'translate';
  onFinish: (score: number, total: number, wrong: number[]) => void;
  /** translate: the first letters only on request (default), always shown as initials (+ full on request), or never */
  hint?: 'request' | 'initials' | 'none';
}) {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<'answer' | 'retype' | 'right'>('answer');
  const [diff, setDiff] = useState<CompareResult | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [hint, setHint] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const speech = useSpeech('en');
  const rate = dictationRate(speech.defaultRate);
  const line = lines[i];
  const finished = i >= lines.length;

  const play = (slow = false) => line && speech.play(`s:${i}`, line.en[0]!, slow ? Math.max(0.5, rate - 0.15) : rate);
  useEffect(() => {
    input.current?.focus();
    // listening: each new sentence plays by itself, so the whole exercise runs from the keyboard
    if (mode === 'listen' && !finished) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per sentence
  }, [i]);
  useEffect(() => {
    if (finished) onFinish(score, lines.length, wrong);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once at the end
  }, [finished]);

  if (finished)
    return (
      <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/5 p-4 font-semibold">
        <CheckCircle2 className="size-5 text-success" aria-hidden /> Xong · đúng ngay lần đầu {score}/{lines.length} câu
      </div>
    );

  const check = () => {
    if (!typed.trim() || !line) return;
    let ok: boolean;
    let d: CompareResult;
    if (mode === 'listen') {
      d = checkDictation(line, typed);
      ok = d.isCorrect;
    } else {
      const r = checkSpeakTranslation(line, typed);
      ok = r.ok;
      d = r.diff;
    }
    setDiff(d);
    if (phase === 'answer') {
      if (ok) setScore((s) => s + 1);
      else setWrong((w) => [...w, i]);
      setPhase(ok ? 'right' : 'retype');
      if (!ok) setTyped('');
    } else if (ok) setPhase('right');
    else setTyped('');
  };
  const next = () => {
    setI((n) => n + 1);
    setTyped('');
    setPhase('answer');
    setDiff(null);
    setHint(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between text-sm text-muted-foreground">
        <span>{mode === 'listen' ? `Nghe chậm (tốc độ ${rate}×) và gõ lại` : 'Dịch sang tiếng Anh'}</span>
        <span className="tabular-nums">
          Câu {i + 1}/{lines.length}
        </span>
      </div>
      <Progress value={(i / lines.length) * 100} className="h-1.5" label="Tiến độ" />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {line!.role}
          </p>
          {mode === 'listen' ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => play()} aria-label="Nghe câu">
                <Volume2 /> Nghe
              </Button>
              <Button variant="ghost" onClick={() => play(true)} aria-label="Nghe chậm hơn">
                <Snail /> Chậm hơn
              </Button>
              <span className="self-center text-xs text-muted-foreground">Ctrl + Space: nghe lại · Ctrl + Shift + Space: chậm hơn</span>
              {phase !== 'answer' && (
                <span className="self-center text-sm text-muted-foreground" lang="vi">
                  Nghĩa: {line!.vi}
                </span>
              )}
            </div>
          ) : (
            <p className="text-xl font-semibold leading-snug" lang="vi">
              {line!.vi}
            </p>
          )}
          {speech.error && <SpeechErrorNotice error={speech.error} language="en" />}
          <Input
            ref={input}
            lang="en"
            value={typed}
            readOnly={phase === 'right'}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              // Ctrl + Space: listen again (Ctrl + Shift + Space: slower)
              if (mode === 'listen' && e.key === ' ' && e.ctrlKey) {
                e.preventDefault();
                play(e.shiftKey);
                return;
              }
              if (e.key !== 'Enter') return;
              e.preventDefault();
              if (phase === 'right') next();
              else check();
            }}
            placeholder={phase === 'retype' ? 'Gõ lại câu đúng… (Enter)' : mode === 'listen' ? 'Gõ câu bạn nghe được… (Enter)' : 'Gõ câu tiếng Anh… (Enter)'}
            className="text-lg"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Câu của bạn"
          />
          {mode === 'translate' && phase === 'answer' && hintMode === 'initials' && !hint && (
            <p className="rounded-md bg-muted px-3 py-1.5 font-mono text-sm tracking-wide text-muted-foreground" lang="en" data-testid="initials">
              {hintFor(line!.en[0]!, 'initials')}
            </p>
          )}
          {mode === 'translate' && phase === 'answer' && hintMode !== 'none' && (
            hint ? (
              <p className="rounded-md bg-muted px-3 py-1.5 font-mono text-sm tracking-wide text-muted-foreground" lang="en">
                {hintFor(line!.en[0]!, 'full')}
              </p>
            ) : (
              <button type="button" onClick={() => setHint(true)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                <Lightbulb className="size-4" aria-hidden /> {hintMode === 'initials' ? 'Gợi ý thêm độ dài từ' : 'Gợi ý chữ cái đầu'}
              </button>
            )
          )}
          {phase === 'retype' && diff && (
            <div className="space-y-2 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-500/10" role="status">
              <p className="flex items-center gap-1.5 font-semibold">
                <X className="size-5 text-rose-600" aria-hidden /> Chưa đúng — xem lại rồi gõ lại câu đúng
              </p>
              <DiffView result={diff} language="en" reveal />
              <p className="text-sm" lang="en">
                <span className="text-muted-foreground">Câu đúng: </span>
                <b>{line!.en[0]}</b>
              </p>
            </div>
          )}
          {phase === 'right' && (
            <div className="space-y-1 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-500/40 dark:bg-emerald-500/10" role="status">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-5 text-emerald-600" aria-hidden /> Chính xác!
              </p>
              <p className="text-sm" lang="en">
                <Highlight text={line!.en[0]!} words={line!.emo} />
              </p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            {phase === 'right' ? (
              <Button onClick={next}>
                {i + 1 < lines.length ? 'Câu tiếp' : 'Xong'} <ArrowRight />
              </Button>
            ) : (
              <Button onClick={check} disabled={!typed.trim()}>
                {mode === 'listen' ? <Headphones /> : null} Kiểm tra
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** The sentence with its emotion words marked. */
export function Highlight({ text, words }: { text: string; words?: string[] }) {
  if (!words?.length) return <>{text}</>;
  const re = new RegExp(`\\b(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-amber-200/70 px-0.5 font-semibold text-inherit dark:bg-amber-500/30" title="Tính từ cảm xúc">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
