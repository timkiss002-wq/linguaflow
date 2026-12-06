import { ArrowRight, CheckCircle2, Keyboard, RotateCcw, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useSrsMode } from '@/features/hsk/api';
import { toUserMessage } from '@/lib/errors';
import { afterBatch, BATCH, type HskCard } from '@/lib/hsk/plan';
import { ratingFor, shuffle, type Mark } from '@/lib/hsk/session';
import { ITEMS, type KoItem } from '@/lib/ko/hangul';
import { buildKoCard, KO_STEP_INFO, KO_STEPS, normalizeKo, readLabel, type KoCard } from '@/lib/ko/session';
import type { Rating } from '@/lib/srs/sm2';
import { cn } from '@/lib/utils';
import { HangulKeyboard } from './HangulKeyboard';
import { useSaveKoBatch } from './api';

const RATING_VI: Record<Rating, { label: string; className: string }> = {
  again: { label: 'Ôn lại sau 10 phút', className: 'text-destructive' },
  hard: { label: 'Hơi khó — gặp lại sớm', className: 'text-warning' },
  good: { label: 'Nhớ', className: 'text-success' },
  easy: { label: 'Rất chắc', className: 'text-primary' },
};

const realEnter = (e: ReactKeyboardEvent) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229;

/** Learn a lesson or review due items, 10 at a time, four rounds. A wrong typed answer is copied once before going on. */
export function KoSession({ ids, cards, isNew, onDone }: { ids: string[]; cards: HskCard[]; isNew: boolean; onDone: () => void }) {
  const byCard = useMemo(() => new Map(cards.map((c) => [c.word_id, c])), [cards]);
  const [seed] = useState(() => Date.now() % 100_000);
  const [practice] = useState<KoCard[]>(() => {
    const learnt = ITEMS.filter((i) => byCard.has(i.id) || ids.includes(i.id));
    return ids
      .map((id) => ITEMS.find((i) => i.id === id))
      .filter((i): i is KoItem => Boolean(i))
      .map((item, k) => buildKoCard(item, learnt, seed + k * 17));
  });
  const [batch, setBatch] = useState(0);
  const [preview, setPreview] = useState(isNew);
  const [stepIdx, setStepIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [marks, setMarks] = useState<Record<string, Mark[]>>({});
  const [answer, setAnswer] = useState<{ mark: Mark; picked?: number; typed?: string } | null>(null);
  const [typed, setTyped] = useState('');
  const [copy, setCopy] = useState('');
  const [copied, setCopied] = useState(false);
  const [results, setResults] = useState<{ item: KoItem; rating: Rating }[]>([]);
  const save = useSaveKoBatch();
  const mode = useSrsMode();
  const speech = useSpeech('ko');
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  const batchCards = practice.slice(batch * BATCH, (batch + 1) * BATCH);
  const rounds = KO_STEPS.map((step, i) => ({ step, cards: i === 0 ? batchCards : shuffle(batchCards, seed + batch * 1009 + i * 101) }));
  const round = rounds[stepIdx]!;
  const card = round.cards[pos];
  const finished = batch * BATCH >= practice.length;
  const total = practice.length * KO_STEPS.length;
  const done = Object.values(marks).reduce((n, m) => n + m.length, 0);
  const typedStep = round.step === 'type' || round.step === 'build';
  const target = !card ? '' : round.step === 'build' ? card.build.text : card.item.text;
  const ready = Boolean(answer && (answer.mark === 'right' || copied));

  const say = (text: string) => void speech.play(`ko:${text}`, text, 0.8);
  const playPrompt = () => {
    if (!card) return;
    if (round.step === 'hear' || round.step === 'type') say(card.item.say);
    if (round.step === 'build' && card.build.prompt === 'listen') say(card.build.say);
  };

  useEffect(() => {
    if (preview || !card) return;
    playPrompt();
    setTimeout(() => input.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, pos, batch, preview]);

  useEffect(() => {
    if (ready) setTimeout(() => nextBtn.current?.focus(), 30);
  }, [ready]);

  const give = (a: { mark: Mark; picked?: number; typed?: string }) => {
    if (!card || answer) return;
    setAnswer(a);
    setMarks((m) => ({ ...m, [card.item.id]: [...(m[card.item.id] ?? []), a.mark] }));
    if (round.step === 'read') say(card.item.say);
  };

  const submit = () => {
    if (!card || !typed.trim() || answer) return;
    give({ mark: normalizeKo(typed) === normalizeKo(target) ? 'right' : 'wrong', typed });
  };

  const finishBatch = () => {
    const now = new Date();
    const rows = batchCards.map((c) => {
      const rating = ratingFor(marks[c.item.id] ?? ['wrong'], byCard.get(c.item.id)?.repetitions ?? 0);
      return { row: afterBatch(c.item.id, byCard.get(c.item.id), rating, mode, now), rating, item: c.item };
    });
    save.mutate(
      rows.map((r) => r.row),
      { onError: (e) => toast.error(`Chưa lưu được nhóm này: ${toUserMessage(e)}`) },
    );
    setResults((r) => [...r, ...rows.map(({ item, rating }) => ({ item, rating }))]);
    setBatch((b) => b + 1);
    setStepIdx(0);
    setPos(0);
    setPreview(isNew);
  };

  const next = () => {
    if (!ready) return;
    setAnswer(null);
    setTyped('');
    setCopy('');
    setCopied(false);
    if (pos + 1 < round.cards.length) return setPos(pos + 1);
    if (stepIdx + 1 < rounds.length) {
      setStepIdx(stepIdx + 1);
      return setPos(0);
    }
    finishBatch();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (preview && e.key === 'Enter') {
        e.preventDefault();
        setPreview(false);
      } else if (ready && e.key === 'Enter') {
        e.preventDefault();
        next();
      } else if (!answer && card && (round.step === 'hear' || round.step === 'read') && ['1', '2', '3', '4'].includes(e.key)) {
        const ch = card[round.step];
        const i = Number(e.key) - 1;
        if (i < ch.options.length) give({ mark: i === ch.answer ? 'right' : 'wrong', picked: i });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) return <Done results={results} onDone={onDone} />;
  if (preview) {
    const items = batchCards.map((c) => c.item);
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="text-center">
          <h2 className="text-xl font-semibold">Xem qua {items.length} chữ mới</h2>
          <p className="text-sm text-muted-foreground">Bấm loa để nghe. Sau đó luyện qua 4 bước.</p>
        </div>
        <Card className="divide-y p-0">
          {items.map((i) => (
            <div key={i.id} className="flex items-center gap-4 px-4 py-3">
              <span className="w-32 shrink-0 text-4xl font-semibold" lang="ko">
                {i.text}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{i.kind === 'word' ? i.meaning : i.rom}</span>
                <span className="block text-sm text-muted-foreground">{i.kind === 'word' ? `${i.rom} · đọc gần: ${i.vi}` : i.vi}</span>
              </span>
              <Button variant="ghost" size="icon" onClick={() => say(i.say)} aria-label={`Nghe ${i.text}`}>
                <Volume2 />
              </Button>
            </div>
          ))}
        </Card>
        <div className="flex justify-center">
          <Button size="lg" onClick={() => setPreview(false)} autoFocus>
            Bắt đầu luyện <span className="text-xs opacity-75">(Enter)</span> <ArrowRight />
          </Button>
        </div>
      </div>
    );
  }
  if (!card) return null;

  const info = KO_STEP_INFO[round.step];
  const item = card.item;
  const choice = round.step === 'hear' ? card.hear : round.step === 'read' ? card.read : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <ol className="flex items-center gap-1">
          {KO_STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-1">
              {i > 0 && <ArrowRight className="size-3 text-muted-foreground" aria-hidden />}
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', i === stepIdx ? 'bg-primary text-primary-foreground' : i < stepIdx ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground')}>Bước {i + 1}</span>
            </li>
          ))}
        </ol>
        <span className="tabular-nums text-muted-foreground">
          Nhóm {batch + 1}/{Math.ceil(practice.length / BATCH)} · {pos + 1}/{round.cards.length}
        </span>
      </div>
      <Progress value={(done / total) * 100} label="Tiến độ" />
      {speech.error && <SpeechErrorNotice error={speech.error} language="ko" />}

      <Card className="space-y-5 p-6 sm:p-8" data-testid="ko-card" data-step={round.step}>
        <div className="space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Bước {info.n} · {info.title}
          </p>
          {(round.step === 'hear' || round.step === 'type' || (round.step === 'build' && card.build.prompt === 'listen')) && (
            <Button variant="outline" size="lg" className="h-16 rounded-full px-8" onClick={playPrompt} aria-label="Nghe lại">
              <Volume2 className="size-6" /> Nghe lại
            </Button>
          )}
          {round.step === 'read' && (
            <p className="text-7xl font-bold" lang="ko">
              {item.text}
            </p>
          )}
          {round.step === 'build' && card.build.prompt === 'listen' && (
            <p className="text-sm text-muted-foreground">
              Ghép: <span lang="ko" className="text-lg text-foreground">{card.build.parts.join(' + ')}</span> = ?
            </p>
          )}
          {round.step === 'build' && card.build.prompt === 'meaning' && <p className="text-2xl font-semibold">{item.meaning}</p>}
        </div>

        {choice && (
          <div className="grid grid-cols-2 gap-2">
            {choice.options.map((o, i) => {
              const right = i === choice.answer;
              const picked = answer?.picked === i;
              return (
                <button
                  key={o}
                  type="button"
                  disabled={Boolean(answer)}
                  onClick={() => give({ mark: right ? 'right' : 'wrong', picked: i })}
                  data-option={i}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border-2 p-3 text-left transition',
                    !answer && 'hover:border-primary/50 hover:bg-accent/60',
                    answer && right && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10',
                    answer && picked && !right && 'border-rose-500 bg-rose-50 dark:bg-rose-500/10',
                    answer && !right && !picked && 'opacity-50',
                  )}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold">{i + 1}</span>
                  <span className={round.step === 'hear' ? 'text-3xl' : 'text-sm'} lang={round.step === 'hear' ? 'ko' : undefined}>
                    {o}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {typedStep && !answer && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                ref={input}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (realEnter(e)) {
                    e.preventDefault();
                    submit();
                  }
                }}
                lang="ko"
                className="h-14 text-center text-3xl"
                placeholder="Gõ chữ Hàn…"
                autoComplete="off"
                spellCheck={false}
                aria-label="Chữ Hàn"
              />
              <Button className="h-14" disabled={!typed.trim()} onClick={submit}>
                <Keyboard /> Kiểm tra
              </Button>
            </div>
            <HangulKeyboard value={typed} onChange={setTyped} />
          </div>
        )}

        {answer && (
          <div className={cn('space-y-2 rounded-xl border p-4 text-sm', answer.mark === 'right' ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-500/10' : 'border-rose-300 bg-rose-50 dark:bg-rose-500/10')} role="status" data-mark={answer.mark}>
            <p className="flex items-center gap-1.5 font-semibold">
              {answer.mark === 'right' ? <CheckCircle2 className="size-4 text-emerald-600" /> : <X className="size-4 text-rose-600" />}
              {answer.mark === 'right' ? 'Đúng!' : 'Chưa đúng'}
              {answer.typed && answer.mark === 'wrong' && (
                <span className="font-normal">
                  · bạn gõ <del lang="ko">{answer.typed}</del>
                </span>
              )}
            </p>
            <div className="flex items-center gap-3">
              <span className="text-4xl font-bold" lang="ko">
                {round.step === 'build' ? card.build.text : item.text}
              </span>
              <span>
                <span className="block font-medium">{readLabel(item)}</span>
                {round.step === 'build' && card.build.parts.length > 0 && (
                  <span className="block text-muted-foreground" lang="ko">
                    {card.build.parts.join(' + ')} = {card.build.text}
                  </span>
                )}
              </span>
              <Button variant="ghost" size="icon" className="ml-auto" onClick={() => say(round.step === 'build' ? card.build.say : item.say)} aria-label="Nghe">
                <Volume2 />
              </Button>
            </div>
          </div>
        )}

        {answer && !ready && (
          <div className="space-y-2 rounded-xl border border-dashed p-4">
            <p className="text-sm font-medium">Nhìn chữ đúng rồi gõ lại một lần</p>
            <div className="flex gap-2">
              <Input
                autoFocus
                value={copy}
                onChange={(e) => setCopy(e.target.value)}
                onKeyDown={(e) => {
                  if (realEnter(e)) {
                    e.preventDefault();
                    if (normalizeKo(copy) === normalizeKo(target)) setCopied(true);
                    else toast.error('Chưa khớp — nhìn kỹ rồi gõ lại.');
                  }
                }}
                lang="ko"
                className="h-12 text-center text-2xl"
                placeholder={target}
                aria-label="Gõ lại chữ đúng"
              />
            </div>
            <HangulKeyboard
              value={copy}
              onChange={(v) => {
                setCopy(v);
                if (normalizeKo(v) === normalizeKo(target)) setCopied(true);
              }}
            />
          </div>
        )}

        {ready && (
          <div className="flex justify-end">
            <Button ref={nextBtn} onClick={next}>
              Tiếp <span className="text-xs opacity-75">(Enter)</span> <ArrowRight />
            </Button>
          </div>
        )}
      </Card>
      <p className="text-center text-xs text-muted-foreground">{info.help}</p>
      <div className="text-center">
        <Button variant="ghost" size="sm" onClick={onDone}>
          Dừng (nhóm đang làm chưa được lưu)
        </Button>
      </div>
    </div>
  );
}

function Done({ results, onDone }: { results: { item: KoItem; rating: Rating }[]; onDone: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-5 text-center">
      <CheckCircle2 className="mx-auto size-10 text-success" />
      <h2 className="text-2xl font-semibold">Xong {results.length} chữ</h2>
      <Card className="divide-y p-0 text-left">
        {results.map((r) => (
          <div key={r.item.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
            <span>
              <b className="text-xl" lang="ko">
                {r.item.text}
              </b>{' '}
              <span className="text-muted-foreground">{readLabel(r.item)}</span>
            </span>
            <span className={cn('shrink-0 text-xs font-medium', RATING_VI[r.rating].className)}>{RATING_VI[r.rating].label}</span>
          </div>
        ))}
      </Card>
      <Button onClick={onDone} autoFocus>
        <RotateCcw /> Xong
      </Button>
    </div>
  );
}
