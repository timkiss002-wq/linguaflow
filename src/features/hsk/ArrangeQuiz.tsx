import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw, Volume2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { toPinyin } from '@/lib/chinese/pinyin';
import { rightOrder, scramble, type GrammarSentence } from '@/lib/hsk/grammar';
import { cn } from '@/lib/utils';

/**
 * Put the pieces in order (HSK writing, 排列词语成句). A wrong sentence comes back at the end until it is built right.
 * Keys: 1–9 pick a piece, Backspace takes the last one back, Enter checks / goes on.
 */
export function ArrangeQuiz({ sentences, onExit }: { sentences: GrammarSentence[]; onExit: () => void }) {
  const [seed] = useState(() => Date.now() % 100_000);
  const [queue, setQueue] = useState(sentences);
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [right, setRight] = useState<boolean | null>(null);
  const [hint, setHint] = useState(false);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const speech = useSpeech('zh');
  const sentence = queue[pos];
  // reshuffled each time a sentence comes back
  const pieces = sentence ? scramble(sentence, seed + pos * 17) : [];
  const complete = picked.length === pieces.length;

  const take = (i: number) => {
    if (right === null && i < pieces.length && !picked.includes(i)) setPicked([...picked, i]);
  };
  const check = () => {
    if (!sentence || !complete || right !== null) return;
    const ok = rightOrder(sentence, picked.map((i) => pieces[i]!));
    setRight(ok);
    if (!ok) {
      setMissed((m) => new Set(m).add(sentence.zh));
      setQueue((q) => [...q, sentence]);
    }
  };
  const next = () => {
    setPos(pos + 1);
    setPicked([]);
    setRight(null);
    setHint(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!sentence) return;
      if (/^[1-9]$/.test(e.key)) take(Number(e.key) - 1);
      else if (e.key === 'Backspace' && right === null) setPicked(picked.slice(0, -1));
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (right === null) check();
        else next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!sentence) {
    return (
      <div className="mx-auto max-w-xl space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h2 className="text-2xl font-semibold">Xong {sentences.length} câu</h2>
        <p className="text-muted-foreground">{sentences.length - missed.size} câu đúng ngay lần đầu.</p>
        <Button onClick={onExit} autoFocus>
          <RotateCcw /> Về ngữ pháp
        </Button>
      </div>
    );
  }

  const end = sentence.zh.slice(sentence.parts.join('').length);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-right text-sm tabular-nums text-muted-foreground">
        Câu {pos + 1}/{queue.length}
      </p>
      <Progress value={(pos / queue.length) * 100} label="Tiến độ" />
      {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}
      <Card className="space-y-5 p-6" data-testid="arrange-card">
        <p className="text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">排列词语 · Sắp xếp thành câu đúng</p>
        <div className="flex flex-wrap justify-center gap-2">
          {pieces.map((p, i) => (
            <button key={i} type="button" disabled={picked.includes(i) || right !== null} onClick={() => take(i)} className="rounded-lg border-2 bg-card px-3 py-2 text-xl transition hover:border-primary/50 disabled:opacity-25" lang="zh">
              <span className="mr-1.5 align-middle text-xs text-muted-foreground">{i + 1}</span>
              {p}
            </button>
          ))}
        </div>
        <div className={cn('flex min-h-16 flex-wrap items-center gap-1.5 border-b-2 pb-2', right === true && 'border-emerald-500', right === false && 'border-rose-500')} aria-label="Câu của bạn" data-testid="arrange-answer">
          {picked.map((i, k) => (
            <button key={i} type="button" disabled={right !== null} onClick={() => setPicked(picked.filter((_, n) => n !== k))} className="rounded-md bg-accent px-2 py-1 text-xl" lang="zh" title="Bỏ ra">
              {pieces[i]}
            </button>
          ))}
          <span className="text-xl text-muted-foreground">{end}</span>
        </div>

        {right === null ? (
          <div className="flex items-center justify-between gap-3">
            {hint ? (
              <p className="text-sm text-muted-foreground">{sentence.vi}</p>
            ) : (
              <button type="button" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" onClick={() => setHint(true)}>
                <Lightbulb className="size-3.5" /> Hiện nghĩa tiếng Việt (gợi ý)
              </button>
            )}
            <Button onClick={check} disabled={!complete}>
              Kiểm tra
            </Button>
          </div>
        ) : (
          <div className={cn('space-y-1 rounded-xl border p-4', right ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10' : 'border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10')} role="status">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {right ? <CheckCircle2 className="size-4 text-emerald-600" aria-hidden /> : <X className="size-4 text-rose-600" aria-hidden />}
              {right ? 'Đúng!' : 'Chưa đúng — câu này sẽ quay lại ở cuối.'}
            </p>
            <p className="text-2xl" lang="zh">
              {sentence.zh}
              <button type="button" className="ml-1 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => void speech.play(`g:${sentence.zh}`, sentence.zh, 0.85)} aria-label="Nghe câu">
                <Volume2 className="size-4" />
              </button>
            </p>
            <p className="text-sm text-muted-foreground">{toPinyin(sentence.zh)}</p>
            <p className="text-sm">{sentence.vi}</p>
            <div className="flex justify-end">
              <Button onClick={next}>
                Tiếp <span className="text-xs opacity-75">(Enter)</span> <ArrowRight />
              </Button>
            </div>
          </div>
        )}
      </Card>
      <div className="text-center">
        <Button variant="ghost" size="sm" onClick={onExit}>
          Dừng
        </Button>
      </div>
    </div>
  );
}
