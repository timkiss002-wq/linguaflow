import { ArrowRight, CheckCircle2, Keyboard, Lightbulb, RotateCcw, TrendingUp, Volume2, XCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { DiffView } from '@/features/dictation/DiffView';
import { TypingDots } from '@/features/vocabulary/TypingDots';
import { compareEnglish } from '@/lib/compare/english';
import type { CompareResult } from '@/lib/compare';
import { toUserMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { nextLevel, useRecordWritingRound, type WritingSentence } from './api';
import { clozeOf, firstLetters, shuffle, STEPS, type Step } from './logic';

/**
 * One round over a handful of phrases, in three steps: (1) listen and type the phrase, (2) read the Vietnamese and type the phrase,
 * (3) fill the gap in the full sentence. In each step the first answer counts; after a mistake the learner types it right once before moving on.
 * A phrase levels up only when all three first answers were right.
 */
export function WritingPractice({ queue, onRestart }: { queue: WritingSentence[]; onRestart: () => void }) {
  const [step, setStep] = useState<Step>(1);
  // steps 2 and 3 show the phrases in a new random order
  const orders = useMemo(() => ({ 1: queue, 2: shuffle(queue), 3: shuffle(queue) }), [queue]);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<'answer' | 'retype' | 'done'>('answer');
  const [feedback, setFeedback] = useState<CompareResult | null>(null);
  const [missedNow, setMissedNow] = useState(false);
  const [showHint, setShowHint] = useState(false);
  /** phrases with at least one wrong first answer, and how many steps went wrong */
  const [missed, setMissed] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState<WritingSentence[] | null>(null);
  const composing = useRef(false);
  const interacted = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const speech = useSpeech('en');
  const record = useRecordWritingRound();

  const order = orders[step];
  const word = order[index];
  const cloze = word ? clozeOf(word) : null;
  const speak = () => word && speech.play(`ws:${word.id}`, word.phrase_en, 0.9);

  useEffect(() => {
    inputRef.current?.focus();
    if (step === 1 && interacted.current) speak();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per card
  }, [step, index]);

  const finish = (finalMissed: Record<string, number>) => {
    setFinished(true);
    record.mutate(
      queue.map((w) => ({ id: w.id, level: w.level, wrong_count: w.wrong_count, allRight: !finalMissed[w.id] })),
      { onSuccess: setSaved, onError: (e) => toast.error(`Chưa lưu được: ${toUserMessage(e)}`) },
    );
  };

  const next = () => {
    setTyped('');
    setPhase('answer');
    setFeedback(null);
    setMissedNow(false);
    setShowHint(false);
    if (index + 1 < order.length) return setIndex(index + 1);
    if (step < 3) {
      setStep((step + 1) as Step);
      return setIndex(0);
    }
    finish(missed);
  };

  const submit = () => {
    if (composing.current) return;
    interacted.current = true;
    if (!word) return;
    if (phase === 'done') return next();
    if (!typed.trim()) return;
    const result = compareEnglish(word.phrase_en, typed, { ignorePunctuation: true });
    if (phase === 'retype') {
      if (result.isCorrect) setPhase('done');
      else {
        setFeedback(result);
        setTyped('');
      }
      return;
    }
    setFeedback(result);
    if (result.isCorrect) setPhase('done');
    else {
      setMissed((m) => ({ ...m, [word.id]: (m[word.id] ?? 0) + 1 }));
      setMissedNow(true);
      setPhase('retype');
      setTyped('');
    }
  };

  if (queue.length === 0) return null;

  if (finished) {
    const right = queue.filter((w) => !missed[w.id]);
    const wrong = queue.filter((w) => missed[w.id]);
    const up = queue.filter((w) => nextLevel(w.level, !missed[w.id]) > w.level);
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <div>
          <h2 className="text-2xl font-semibold">Xong lượt luyện</h2>
          <p className="mt-1 text-muted-foreground">
            {right.length}/{queue.length} cụm đúng ngay lần đầu ở cả 3 bước
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-4">
            <CheckCircle2 className="mx-auto size-4 text-success" />
            <p className="mt-1 text-2xl font-semibold">{right.length}</p>
            <p className="text-xs text-muted-foreground">Đúng cả 3 bước</p>
          </Card>
          <Card className="p-4">
            <XCircle className="mx-auto size-4 text-destructive" />
            <p className="mt-1 text-2xl font-semibold">{wrong.length}</p>
            <p className="text-xs text-muted-foreground">Cần luyện lại</p>
          </Card>
          <Card className="p-4">
            <TrendingUp className="mx-auto size-4 text-primary" />
            <p className="mt-1 text-2xl font-semibold">{up.length}</p>
            <p className="text-xs text-muted-foreground">Lên cấp</p>
          </Card>
        </div>
        {wrong.length > 0 && (
          <div className="rounded-md bg-muted/60 p-3 text-left text-sm">
            <p className="mb-1 font-medium">Cụm còn sai (sẽ quay lại sớm):</p>
            <ul className="space-y-0.5">
              {wrong.map((w) => (
                <li key={w.id}>
                  <span className="font-medium">{w.phrase_en}</span> <span className="text-muted-foreground">· {w.phrase_vi}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={onRestart} disabled={!saved && record.isPending}>
            <RotateCcw /> Luyện tiếp
          </Button>
          <Button variant="outline" asChild>
            <Link to="/writing-notebook">Về Sổ từ writing</Link>
          </Button>
        </div>
      </div>
    );
  }

  const info = STEPS[step];
  const total = queue.length * 3;
  const done = (step - 1) * queue.length + index;
  const hintText = firstLetters(word!.phrase_en);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {info.title} · {index + 1}/{order.length}
        </span>
        <TypingDots level={word!.level} />
      </div>
      <Progress value={(done / total) * 100} label="Tiến độ lượt luyện" />
      {speech.error && <SpeechErrorNotice error={speech.error} language="en" />}

      <Card className="space-y-5 p-6">
        <p className="text-sm text-muted-foreground">{info.help}</p>

        {step === 1 && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => ((interacted.current = true), speak())}
              aria-label="Nghe cụm từ"
              className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow hover:scale-105"
            >
              <Volume2 className="size-7" />
            </button>
          </div>
        )}
        {step === 2 && <p className="text-center text-2xl font-medium">{word!.phrase_vi || word!.sentence_vi}</p>}
        {step === 3 && cloze && (
          <div className="space-y-3">
            <p className="text-lg font-medium">{word!.sentence_vi}</p>
            <p className="text-lg leading-relaxed" lang="en">
              {cloze.before}
              <span className="mx-1 inline-block min-w-24 border-b-2 border-primary text-center font-semibold text-primary">{phase === 'answer' ? ' ' : cloze.answer}</span>
              {cloze.after}
            </p>
          </div>
        )}

        {phase === 'answer' && (
          <div className="text-center">
            {showHint ? (
              <p className="font-mono text-lg tracking-widest text-muted-foreground" lang="en">
                {hintText}
              </p>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setShowHint(true)}>
                <Lightbulb /> Gợi ý
              </Button>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-3"
        >
          <input
            ref={inputRef}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onCompositionStart={() => (composing.current = true)}
            onCompositionEnd={() => setTimeout(() => (composing.current = false), 0)}
            readOnly={phase === 'done'}
            lang="en"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={phase === 'retype' ? 'Gõ lại cho đúng' : 'Câu trả lời'}
            placeholder={phase === 'retype' ? 'Gõ lại cho đúng để tiếp tục…' : 'Gõ rồi bấm Enter'}
            className={cn(
              'h-12 w-full rounded-md border bg-background px-4 text-center text-xl shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              phase === 'done' && 'border-success bg-success/5',
              phase === 'retype' && 'border-destructive',
            )}
          />

          {phase !== 'answer' && feedback && (
            <div className={cn('rounded-md p-3 text-sm', phase === 'done' && !missedNow ? 'bg-success/10' : 'bg-muted/60')} aria-live="polite">
              {phase === 'done' && !missedNow ? (
                <p className="font-medium text-success">Đúng rồi!</p>
              ) : phase === 'done' ? (
                <p className="font-medium text-success">Đúng rồi — cụm này sẽ quay lại sớm.</p>
              ) : (
                <>
                  <p className="mb-1 font-medium text-destructive">Chưa đúng — đáp án là:</p>
                  <DiffView result={feedback} language="en" reveal />
                </>
              )}
              {step !== 1 && (
                <p className="mt-2 text-muted-foreground">
                  <span lang="en" className="font-medium text-foreground">
                    {word!.phrase_en}
                  </span>{' '}
                  {word!.phrase_vi && `· ${word!.phrase_vi}`}
                </p>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={phase !== 'done' && !typed.trim()}>
            {phase === 'done' ? (
              <>
                Tiếp <ArrowRight />
              </>
            ) : (
              <>
                <Keyboard /> Kiểm tra
              </>
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
