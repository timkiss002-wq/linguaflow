import { ArrowRight, CheckCircle2, Eye, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useSpeech } from '@/features/audio/useSpeech';
import { ROUNDS, maskSentence, saveMemorized, splitTail, type Unit } from '@/lib/speaking/memorize';
import { cn } from '@/lib/utils';
import { Highlight } from './SpeakRunner';

/**
 * Learn an answer by heart in 5 rounds: full text → 30 % hidden → 60 % hidden → first letters → outline only.
 * Say it aloud from memory each round; click a blank to peek (counted). Enter / "Lượt tiếp" moves on.
 */
export function Memorize({ unit, onDone }: { unit: Unit; onDone?: () => void }) {
  const [r, setR] = useState(0);
  const [peeked, setPeeked] = useState<Set<string>>(new Set());
  const [peeks, setPeeks] = useState<number[]>(ROUNDS.map(() => 0));
  const [finished, setFinished] = useState(false);
  const speech = useSpeech('en');
  const round = ROUNDS[r]!;
  const seed = `${unit.topic.id}:${unit.id}`;
  const masked = useMemo(() => unit.lines.map((l, i) => maskSentence(l.en[0]!, round, `${seed}:${i}`)), [unit, round, seed]);

  const next = () => {
    if (r + 1 < ROUNDS.length) {
      setR(r + 1);
      setPeeked(new Set());
    } else {
      setFinished(true);
      saveMemorized(unit.topic.id, unit.id, peeks[ROUNDS.length - 1]! + peeks[ROUNDS.length - 2]!);
      onDone?.();
    }
  };
  const again = () => setPeeked(new Set());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !finished && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const peek = (k: string) => {
    if (peeked.has(k)) return;
    setPeeked(new Set(peeked).add(k));
    setPeeks((p) => p.map((x, i) => (i === r ? x + 1 : x)));
  };

  if (finished)
    return (
      <div className="space-y-3 rounded-xl border border-success/40 bg-success/5 p-4">
        <p className="flex items-center gap-1.5 font-semibold">
          <CheckCircle2 className="size-5 text-success" aria-hidden /> Xong 5 lượt
        </p>
        <ul className="text-sm text-muted-foreground">
          {ROUNDS.slice(1).map((x, i) => (
            <li key={x.n}>
              Lượt {x.n}: nhìn trộm {peeks[i + 1]} chữ
            </li>
          ))}
        </ul>
        <p className="text-sm">{peeks.slice(3).every((x) => x === 0) ? 'Bạn đã nói được từ chữ cái đầu và dàn ý mà không cần nhìn — gần như đã thuộc.' : 'Còn nhìn trộm ở các lượt cuối — làm lại thêm một lần nữa, hôm sau làm lại sẽ nhớ lâu hơn.'}</p>
        <Button variant="outline" onClick={() => (setR(0), setFinished(false), setPeeks(ROUNDS.map(() => 0)), setPeeked(new Set()))}>
          <RotateCcw /> Làm lại từ đầu
        </Button>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Lượt {round.n}/{ROUNDS.length} · <b className="text-foreground">{round.name}</b>
        </span>
        {round.n > 1 && round.hide !== 'outline' && <span>Bấm vào chỗ trống để nhìn trộm (có tính)</span>}
      </div>
      <Progress value={(r / ROUNDS.length) * 100} className="h-1.5" label="Tiến độ học thuộc" />

      <div className="rounded-xl border bg-card p-5">
        {round.hide === 'outline' ? (
          <ol className="list-decimal space-y-1.5 pl-5 text-base">
            {unit.outline.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ol>
        ) : (
          <div className="space-y-2 text-lg leading-loose" lang="en" data-testid="memorize-text">
            {masked.map((pieces, li) => (
              <p key={li}>
                {round.hide === 0 ? (
                  <Highlight text={unit.lines[li]!.en[0]!} words={unit.lines[li]!.emo} />
                ) : (
                  pieces.map((p, wi) => {
                    const k = `${li}:${wi}`;
                    const { word, tail } = splitTail(p.text);
                    return (
                      <span key={wi}>
                        {p.hidden && !peeked.has(k) ? (
                          <button
                            type="button"
                            onClick={() => peek(k)}
                            className="mx-0.5 inline-block rounded border-b-2 border-dashed border-muted-foreground/50 bg-muted px-1 align-baseline font-mono text-muted-foreground/70"
                            aria-label="Chữ bị ẩn — bấm để xem"
                          >
                            {'_'.repeat(Math.max(2, word.length))}
                          </button>
                        ) : (
                          <span className={cn(p.hidden && 'rounded bg-amber-100 px-0.5 dark:bg-amber-500/20', round.hide === 'initials' && 'font-mono tracking-wide')}>{word}</span>
                        )}
                        {tail}{' '}
                      </span>
                    );
                  })
                )}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => speech.play('memorize', unit.lines.map((l) => l.en[0]).join(' '), speech.defaultRate)}>
            <Volume2 /> Nghe mẫu
          </Button>
          {round.n > 1 && peeked.size > 0 && (
            <Button variant="ghost" onClick={again}>
              <Eye /> Ẩn lại, nói lại lượt này
            </Button>
          )}
        </div>
        <Button onClick={next} autoFocus>
          {r + 1 < ROUNDS.length ? 'Đã nói xong · lượt tiếp' : 'Hoàn thành'} <ArrowRight />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Mỗi lượt: nói to cả câu trả lời, kể cả những chữ bị ẩn. Enter để sang lượt tiếp.</p>
    </div>
  );
}
