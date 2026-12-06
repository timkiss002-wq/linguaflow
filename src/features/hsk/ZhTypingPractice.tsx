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
import type { CompareResult } from '@/lib/compare';
import { toUserMessage } from '@/lib/errors';
import { afterTyping, checkTyping, exerciseFor, MODE_INFO, type TypingState } from '@/lib/hsk/typing';
import type { HskWord } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';
import { Annotated } from './Annotated';
import { useRecordHskTyping } from './api';

interface Result {
  id: string;
  hz: string;
  correct: boolean;
  levelBefore: number;
  levelAfter: number;
}

/**
 * Same as the English notebook's typing practice: one pass over the queue, the first answer for each word is what
 * counts (and moves its typing level); after a mistake the word must be typed correctly once before moving on.
 */
export function ZhTypingPractice({ queue: initialQueue, state, onRestart }: { queue: HskWord[]; state: Map<string, TypingState>; onRestart: () => void }) {
  const [queue] = useState(initialQueue);
  // levels as they were when the round started (the exercise must not change after answering)
  const [startLevels] = useState(() => new Map(initialQueue.map((w) => [w.id, state.get(w.id)?.typing_level ?? 0])));
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<'answer' | 'retype' | 'done'>('answer');
  const [feedback, setFeedback] = useState<CompareResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [missed, setMissed] = useState(false);
  const composing = useRef(false);
  const record = useRecordHskTyping();
  const inputRef = useRef<HTMLInputElement>(null);
  const speech = useSpeech('zh');

  const word = queue[index];
  const level = word ? (startLevels.get(word.id) ?? 0) : 0;
  const exercise = useMemo(() => (word ? exerciseFor(word, level) : null), [word, level]);
  const finished = index >= queue.length;
  const speak = () => word && speech.play(`t:${word.id}`, word.hz, 0.85);

  useEffect(() => {
    inputRef.current?.focus();
    if (exercise?.mode === 'listen') speak();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per card
  }, [index]);

  const next = () => {
    setIndex((i) => i + 1);
    setTyped('');
    setPhase('answer');
    setFeedback(null);
    setShowHint(false);
    setMissed(false);
  };

  const submit = () => {
    if (composing.current) return;
    if (!word || !exercise) return;
    if (phase === 'done') return next();
    if (!typed.trim()) return;
    const result = checkTyping(word, typed);

    if (phase === 'retype') {
      if (result.isCorrect) setPhase('done');
      else {
        setFeedback(result);
        setTyped('');
      }
      return;
    }

    // first answer for this word: save it and move the typing level
    const updated = afterTyping(state.get(word.id), word.id, result.isCorrect);
    record.mutate(updated, { onError: (e) => toast.error(`Chưa lưu được: ${toUserMessage(e)}`) });
    setResults((r) => [...r, { id: word.id, hz: word.hz, correct: result.isCorrect, levelBefore: level, levelAfter: updated.typing_level }]);
    if (exercise.mode !== 'listen') speak();
    setFeedback(result);
    if (result.isCorrect) setPhase('done');
    else {
      setMissed(true);
      setPhase('retype');
      setTyped('');
    }
  };

  if (queue.length === 0) return null;

  if (finished) {
    const correct = results.filter((r) => r.correct).length;
    const up = results.filter((r) => r.levelAfter > r.levelBefore);
    const ready = results.filter((r) => r.levelAfter === 4 && r.levelBefore < 4);
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <div>
          <h2 className="text-2xl font-semibold">Xong lượt luyện gõ</h2>
          <p className="mt-1 text-muted-foreground">
            Đúng ngay lần đầu {correct}/{results.length} từ
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-4">
            <CheckCircle2 className="mx-auto size-4 text-success" />
            <p className="mt-1 text-2xl font-semibold">{correct}</p>
            <p className="text-xs text-muted-foreground">Đúng</p>
          </Card>
          <Card className="p-4">
            <XCircle className="mx-auto size-4 text-destructive" />
            <p className="mt-1 text-2xl font-semibold">{results.length - correct}</p>
            <p className="text-xs text-muted-foreground">Cần luyện thêm</p>
          </Card>
          <Card className="p-4">
            <TrendingUp className="mx-auto size-4 text-primary" />
            <p className="mt-1 text-2xl font-semibold">{up.length}</p>
            <p className="text-xs text-muted-foreground">Lên cấp</p>
          </Card>
        </div>
        {ready.length > 0 && (
          <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">
            <span lang="zh">{ready.map((r) => r.hz).join('、')}</span> đã đủ 4 cấp gõ.
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={onRestart} autoFocus>
            <RotateCcw /> Luyện tiếp
          </Button>
          <Button variant="outline" asChild>
            <Link to="/zh/tu-vung">Về sổ từ</Link>
          </Button>
        </div>
      </div>
    );
  }

  const mode = exercise!.mode;
  const w = word!;
  const reveal = phase !== 'answer';

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {index + 1} / {queue.length}
        </span>
        <span className="flex items-center gap-2">
          {MODE_INFO[mode].title} <TypingDots level={level} />
        </span>
      </div>
      <Progress value={(index / queue.length) * 100} label="Tiến độ luyện gõ" />
      {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}

      <Card className="space-y-5 p-6" data-testid="zh-typing" data-mode={mode}>
        <p className="text-sm text-muted-foreground">{MODE_INFO[mode].help}</p>

        {mode === 'listen' && (
          <div className="flex justify-center">
            <button type="button" onClick={speak} aria-label="Nghe từ" className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow hover:scale-105">
              <Volume2 className="size-7" />
            </button>
          </div>
        )}
        {mode === 'meaning' && <p className="text-center text-2xl font-medium">{w.vi}</p>}
        {/* characters only: pinyin and meaning come after answering */}
        {mode === 'copy' && (
          <p className="text-center text-5xl font-semibold" lang="zh">
            {w.hz}
          </p>
        )}
        {mode === 'cloze' && exercise!.cloze && (
          <div className="space-y-2">
            <p className="text-xl leading-relaxed" lang="zh">
              <Annotated text={exercise!.cloze.before} notes={exercise!.cloze.example.notes} />
              <span className="mx-1 inline-block min-w-16 border-b-2 border-primary text-center font-semibold text-primary">{phase === 'answer' ? ' ' : w.hz}</span>
              <Annotated text={exercise!.cloze.after} notes={exercise!.cloze.example.notes} />
            </p>
            <p className="text-sm text-muted-foreground">{exercise!.cloze.example.vi}</p>
          </div>
        )}

        {mode !== 'copy' && phase === 'answer' && (
          <div className="text-center">
            {showHint ? (
              <p className="text-lg tracking-wide text-muted-foreground">{w.py}</p>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setShowHint(true)}>
                <Lightbulb /> Gợi ý pinyin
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
            onKeyDown={(e) => {
              // Pinyin IME: Enter confirms characters, it must not submit the answer.
              if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault();
            }}
            readOnly={phase === 'done'}
            lang="zh"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={phase === 'retype' ? 'Gõ lại chữ đúng' : 'Câu trả lời'}
            placeholder={phase === 'retype' ? 'Gõ lại chữ đúng để đi tiếp…' : 'Gõ chữ Hán rồi Enter'}
            className={cn(
              'h-12 w-full rounded-md border bg-background px-4 text-center text-xl shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              phase === 'done' && 'border-success bg-success/5',
              phase === 'retype' && 'border-destructive',
            )}
          />

          {phase !== 'answer' && feedback && (
            <div className={cn('rounded-md p-3 text-sm', phase === 'done' && !missed ? 'bg-success/10' : 'bg-muted/60')} aria-live="polite">
              {phase === 'done' && !missed ? (
                <p className="font-medium text-success">Đúng!</p>
              ) : phase === 'done' ? (
                <p className="font-medium text-success">Đúng rồi — từ này sẽ quay lại sớm.</p>
              ) : (
                <>
                  <p className="mb-1 font-medium text-destructive">Chưa đúng — đáp án là:</p>
                  <DiffView result={feedback} language="zh" reveal />
                </>
              )}
              {reveal && (
                <p className="mt-2 text-muted-foreground">
                  <span lang="zh" className="text-lg font-medium text-foreground">
                    {w.hz}
                  </span>{' '}
                  {w.py} · {w.vi}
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
