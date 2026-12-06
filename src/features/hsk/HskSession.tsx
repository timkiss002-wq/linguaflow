import { ArrowRight, CheckCircle2, Eye, Lightbulb, RotateCcw, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { toPinyin } from '@/lib/chinese/pinyin';
import { toUserMessage } from '@/lib/errors';
import { afterBatch, BATCH, type HskCard } from '@/lib/hsk/plan';
import { buildCard, checkTyped, hasStep, ratingFor, shuffle, STEP_INFO, STEPS, type Card as HskPractice, type Mark, type Step } from '@/lib/hsk/session';
import { levelOf, type HskBook, type HskWord } from '@/lib/hsk/words';
import type { Rating } from '@/lib/srs/sm2';
import { cn } from '@/lib/utils';
import { Annotated } from './Annotated';
import { useSaveBatch, useSrsMode } from './api';

const RATING_VI: Record<Rating, { label: string; className: string }> = {
  again: { label: 'Ôn lại sau 10 phút', className: 'text-destructive' },
  hard: { label: 'Hơi khó — gặp lại sớm', className: 'text-warning' },
  good: { label: 'Nhớ', className: 'text-success' },
  easy: { label: 'Rất chắc', className: 'text-primary' },
};

interface Answer {
  mark: Mark;
  note: string | null;
  typed: string;
  /** level 3: option picked */
  picked?: number;
}

/** Enter in a Chinese IME confirms the candidate; only a "real" Enter submits. */
const realEnter = (e: ReactKeyboardEvent) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229;

/**
 * Learn or review words 10 at a time: five rounds over the batch (listen → meaning → copy → choose → gap).
 * Each finished batch is saved; stopping halfway keeps the batches already done.
 */
export function HskSession({ book, ids, cards, isNew, onDone }: { book: HskBook; ids: string[]; cards: HskCard[]; isNew: boolean; onDone: () => void }) {
  const byCard = useMemo(() => new Map(cards.map((c) => [c.word_id, c])), [cards]);
  // built once: options must not reshuffle while answering
  const [practice] = useState<HskPractice[]>(() => {
    const seed = Date.now() % 100_000;
    return ids
      .map((id) => book.byId.get(id))
      .filter((w): w is HskWord => Boolean(w))
      .map((w, i) => buildCard(w, book.all.filter((x) => levelOf(x.id) === levelOf(w.id)), seed + i * 13 + (byCard.get(w.id)?.repetitions ?? 0)));
  });
  const [batch, setBatch] = useState(0);
  // from step 2 on, each round goes through the 10 words in a new random order
  const [orderSeed] = useState(() => Date.now() % 100_000);
  const [showMeaning, setShowMeaning] = useState(false);
  const [preview, setPreview] = useState(isNew);
  const [stepIdx, setStepIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [marks, setMarks] = useState<Record<string, Mark[]>>({});
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [typed, setTyped] = useState('');
  const [copy, setCopy] = useState('');
  const [copied, setCopied] = useState(false);
  const [hint, setHint] = useState(false);
  const [results, setResults] = useState<{ word: HskWord; rating: Rating }[]>([]);
  const save = useSaveBatch();
  const mode = useSrsMode();
  const speech = useSpeech('zh');
  const input = useRef<HTMLInputElement>(null);
  const copyInput = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  const batchCards = practice.slice(batch * BATCH, (batch + 1) * BATCH);
  const rounds = STEPS.map((step, i) => {
    const cards = batchCards.filter((c) => hasStep(c, step));
    return { step, cards: i === 0 ? cards : shuffle(cards, orderSeed + batch * 1009 + i * 101) };
  }).filter((r) => r.cards.length);
  const round = rounds[stepIdx];
  const card = round?.cards[pos];
  const finished = batch * BATCH >= practice.length;
  const totalSteps = practice.reduce((n, c) => n + STEPS.filter((s) => hasStep(c, s)).length, 0);
  const doneSteps = Object.values(marks).reduce((n, m) => n + m.length, 0);
  const word = card?.word;
  // a wrong answer is copied once correctly before going on
  const mustCopy = Boolean(answer && answer.mark === 'wrong');
  const ready = Boolean(answer && (!mustCopy || copied));

  const say = (text: string, key = text) => void speech.play(`hsk:${key}`, text, 0.85);

  useEffect(() => {
    if (preview || !card) return;
    if (round?.step === 'listen') say(card.word.hz);
    setTimeout(() => input.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, pos, batch, preview]);

  useEffect(() => {
    if (mustCopy && !copied) setTimeout(() => copyInput.current?.focus(), 30);
    else if (ready) setTimeout(() => nextBtn.current?.focus(), 30);
  }, [mustCopy, copied, ready]);

  const give = (a: Answer) => {
    if (!card || answer) return;
    setAnswer(a);
    setMarks((m) => ({ ...m, [card.word.id]: [...(m[card.word.id] ?? []), a.mark] }));
    if (round?.step !== 'listen') say(card.word.hz);
  };

  const submit = () => {
    if (!word || !typed.trim() || answer) return;
    // listening only: another real word with exactly the same sound is not a mistake (权力 / 权利)
    const r = checkTyped(word.hz, typed, round?.step === 'listen' ? (t) => book.all.some((w) => w.hz === t) : undefined);
    give({ ...r, typed });
  };

  const submitCopy = () => {
    if (!word) return;
    if (checkTyped(word.hz, copy).mark === 'right') setCopied(true);
    else toast.error('Chưa khớp — nhìn kỹ từng chữ rồi gõ lại.');
  };

  const finishBatch = () => {
    const now = new Date();
    const rows = batchCards.map((c) => {
      const rating = ratingFor(marks[c.word.id] ?? ['wrong'], byCard.get(c.word.id)?.repetitions ?? 0);
      return { row: afterBatch(c.word.id, byCard.get(c.word.id), rating, mode, now), rating, word: c.word };
    });
    save.mutate(
      rows.map((r) => r.row),
      { onError: (e) => toast.error(`Chưa lưu được nhóm này: ${toUserMessage(e)}`) },
    );
    setResults((r) => [...r, ...rows.map(({ word: w, rating }) => ({ word: w, rating }))]);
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
    setHint(false);
    setShowMeaning(false);
    if (round && pos + 1 < round.cards.length) return setPos(pos + 1);
    if (stepIdx + 1 < rounds.length) {
      setStepIdx(stepIdx + 1);
      return setPos(0);
    }
    finishBatch();
  };

  // keys outside the text boxes: 1–4 choose, Enter goes on, Space replays the word in level 1
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (preview && e.key === 'Enter') {
        e.preventDefault();
        setPreview(false);
      } else if (ready && e.key === 'Enter') {
        e.preventDefault();
        next();
      } else if (!answer && round?.step === 'choose' && card?.choose && ['1', '2', '3', '4'].includes(e.key)) {
        const i = Number(e.key) - 1;
        if (i < card.choose.options.length) give({ mark: i === card.choose.answer ? 'right' : 'wrong', note: null, typed: card.choose.options[i]!, picked: i });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) return <Done results={results} onDone={onDone} />;
  if (preview) return <Preview words={batchCards.map((c) => c.word)} batch={batch} batches={Math.ceil(practice.length / BATCH)} onSay={say} onStart={() => setPreview(false)} />;
  if (!round || !card || !word) return null;

  const info = STEP_INFO[round.step];
  const sentence = round.step === 'choose' ? card.choose : round.step === 'gap' ? card.gap : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <ol className="flex flex-wrap items-center gap-1" aria-label="Các cấp luyện">
          {STEPS.map((s, i) => {
            const at = round.step === s;
            const idx = rounds.findIndex((r) => r.step === s);
            const past = idx >= 0 && idx < stepIdx;
            return (
              <li key={s} className="flex items-center gap-1">
                {i > 0 && <ArrowRight className="size-3 text-muted-foreground" aria-hidden />}
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', at ? 'bg-primary text-primary-foreground' : past ? 'bg-accent text-accent-foreground' : idx < 0 ? 'bg-muted text-muted-foreground/50 line-through' : 'bg-muted text-muted-foreground')} aria-current={at ? 'step' : undefined} title={idx < 0 ? 'Nhóm này chưa có câu ví dụ' : undefined}>
                  Bước {STEP_INFO[s].level}
                </span>
              </li>
            );
          })}
        </ol>
        <span className="tabular-nums text-muted-foreground">
          Nhóm {batch + 1}/{Math.ceil(practice.length / BATCH)} · từ {pos + 1}/{round.cards.length}
        </span>
      </div>
      <Progress value={(doneSteps / totalSteps) * 100} label="Tiến độ" />
      {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}

      <Card className="space-y-5 p-6 sm:p-8" data-testid="hsk-card" data-step={round.step}>
        <div className="space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Bước {info.level} · {info.title}
          </p>

          {round.step === 'listen' && (
            <Button variant="outline" size="lg" className="h-16 rounded-full px-8" onClick={() => say(word.hz)} aria-label="Nghe lại từ">
              <Volume2 className="size-6" /> Nghe lại
            </Button>
          )}
          {round.step === 'meaning' && <p className="text-2xl font-semibold sm:text-3xl">{word.vi}</p>}
          {round.step === 'copy' && (
            // characters only: pinyin and meaning come in the feedback after answering
            <p className="text-6xl font-bold tracking-wide" lang="zh">
              {word.hz}
            </p>
          )}
          {sentence && (
            <div className="space-y-2">
              <p className="text-2xl leading-relaxed sm:text-3xl" lang="zh">
                <Annotated text={sentence.before} notes={sentence.example.notes} />
                <span className={cn('mx-1 inline-block min-w-16 border-b-2 px-1 text-center font-semibold', answer ? (answer.mark === 'wrong' ? 'border-rose-500 text-rose-600' : 'border-emerald-500 text-emerald-700 dark:text-emerald-400') : 'border-primary text-primary')}>
                  {answer ? word.hz : round.step === 'gap' && typed ? typed : ' '}
                </span>
                <Annotated text={sentence.after} notes={sentence.example.notes} />
              </p>
              {round.step === 'choose' && !answer && !showMeaning ? (
                <button type="button" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" onClick={() => setShowMeaning(true)}>
                  <Lightbulb className="size-3.5" /> Hiện nghĩa tiếng Việt (gợi ý)
                </button>
              ) : (
                <p className="text-muted-foreground">{sentence.example.vi}</p>
              )}
            </div>
          )}
          {round.step === 'gap' && !answer && (
            <button type="button" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" onClick={() => setHint(true)}>
              <Lightbulb className="size-3.5" /> {hint ? word.py : 'Gợi ý pinyin'}
            </button>
          )}
        </div>

        {round.step === 'choose' && card.choose && (
          <div className="grid grid-cols-2 gap-2">
            {card.choose.options.map((o, i) => {
              const right = i === card.choose!.answer;
              const picked = answer?.picked === i;
              return (
                <button
                  key={o}
                  type="button"
                  disabled={Boolean(answer)}
                  onClick={() => give({ mark: right ? 'right' : 'wrong', note: null, typed: o, picked: i })}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border-2 p-3 text-left transition',
                    !answer && 'hover:border-primary/50 hover:bg-accent/60',
                    answer && right && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10',
                    answer && picked && !right && 'border-rose-500 bg-rose-50 dark:bg-rose-500/10',
                    answer && !right && !picked && 'opacity-50',
                  )}
                  data-option={i}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold">{i + 1}</span>
                  <span className="text-2xl" lang="zh">
                    {o}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {round.step !== 'choose' && !answer && (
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
              lang="zh"
              className="h-14 text-center text-2xl"
              placeholder="Gõ chữ Hán…"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Chữ Hán"
            />
            <Button className="h-14" disabled={!typed.trim()} onClick={submit}>
              Kiểm tra
            </Button>
          </div>
        )}

        {answer && <Feedback answer={answer} word={word} step={round.step} example={sentence?.example ?? null} onSay={say} />}

        {mustCopy && !copied && (
          <div className="space-y-2 rounded-xl border border-dashed p-4">
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <Eye className="size-4" /> Nhìn chữ đúng rồi gõ lại một lần
            </p>
            <div className="flex gap-2">
              <Input
                ref={copyInput}
                value={copy}
                onChange={(e) => setCopy(e.target.value)}
                onKeyDown={(e) => {
                  if (realEnter(e)) {
                    e.preventDefault();
                    submitCopy();
                  }
                }}
                lang="zh"
                className="h-12 text-center text-xl"
                placeholder={word.hz}
                autoComplete="off"
                spellCheck={false}
                aria-label="Gõ lại chữ Hán"
              />
              <Button className="h-12" variant="secondary" disabled={!copy.trim()} onClick={submitCopy}>
                Xong
              </Button>
            </div>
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

function Preview({ words, batch, batches, onSay, onStart }: { words: HskWord[]; batch: number; batches: number; onSay: (t: string) => void; onStart: () => void }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          Nhóm {batch + 1}/{batches}
        </p>
        <h2 className="text-xl font-semibold">Xem qua {words.length} từ mới</h2>
        <p className="text-sm text-muted-foreground">Nhìn kỹ mặt chữ, bấm loa để nghe. Sau đó luyện qua 5 bước.</p>
      </div>
      <Card className="divide-y p-0">
        {words.map((w) => (
          <div key={w.id} className="flex items-center gap-4 px-4 py-3">
            <span className="w-28 shrink-0 text-3xl font-semibold" lang="zh">
              {w.hz}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-muted-foreground">{w.py}</span>
              <span className="block">{w.vi}</span>
            </span>
            <Button variant="ghost" size="icon" onClick={() => onSay(w.hz)} aria-label={`Nghe ${w.hz}`}>
              <Volume2 />
            </Button>
          </div>
        ))}
      </Card>
      <div className="flex justify-center">
        <Button size="lg" onClick={onStart} autoFocus>
          Bắt đầu luyện <span className="text-xs opacity-75">(Enter)</span> <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

function Feedback({ answer, word, step, example, onSay }: { answer: Answer; word: HskWord; step: Step; example: { zh: string; vi: string; notes?: { w: string; py: string; vi: string }[] } | null; onSay: (t: string, key?: string) => void }) {
  const good = answer.mark === 'right';
  return (
    <div className={cn('space-y-2 rounded-xl border p-4 text-sm', good ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10' : 'border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10')} role="status" data-mark={answer.mark}>
      <p className="flex items-center gap-1.5 font-semibold">
        {good ? <CheckCircle2 className="size-4 text-emerald-600" aria-hidden /> : <X className="size-4 text-rose-600" aria-hidden />}
        {good ? 'Đúng!' : 'Chưa đúng'}
        {answer.note && <span className="font-normal">· {answer.note}</span>}
      </p>
      {!good && step !== 'choose' && (
        <p lang="zh">
          Bạn gõ: <del className="text-rose-700 dark:text-rose-300">{answer.typed}</del>
        </p>
      )}
      <div className="flex items-center gap-3">
        <span className="text-4xl font-bold" lang="zh">
          {word.hz}
        </span>
        <span>
          <span className="block text-muted-foreground">{word.py}</span>
          <span className="block font-medium">{word.vi}</span>
        </span>
        <Button variant="ghost" size="icon" className="ml-auto" onClick={() => onSay(word.hz)} aria-label={`Nghe ${word.hz}`}>
          <Volume2 />
        </Button>
      </div>
      {example && (
        <div className="space-y-0.5 border-t pt-2">
          <p className="text-base" lang="zh">
            <Annotated text={example.zh} notes={example.notes} />
            <button type="button" className="ml-1 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => onSay(example.zh, `ex:${example.zh}`)} aria-label="Nghe câu ví dụ">
              <Volume2 className="size-4" />
            </button>
          </p>
          <p className="text-muted-foreground">{toPinyin(example.zh)}</p>
        </div>
      )}
    </div>
  );
}

function Done({ results, onDone }: { results: { word: HskWord; rating: Rating }[]; onDone: () => void }) {
  const remembered = results.filter((r) => r.rating === 'good' || r.rating === 'easy').length;
  return (
    <div className="mx-auto max-w-xl space-y-5 text-center">
      <CheckCircle2 className="mx-auto size-10 text-success" />
      <div>
        <h2 className="text-2xl font-semibold">Xong {results.length} từ</h2>
        <p className="text-muted-foreground">{remembered} từ nhớ chắc mặt chữ</p>
      </div>
      {results.length > 0 && (
        <Card className="divide-y p-0 text-left">
          {results.map((r) => (
            <div key={r.word.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
              <span>
                <b className="text-lg" lang="zh">
                  {r.word.hz}
                </b>{' '}
                <span className="text-muted-foreground">
                  {r.word.py} — {r.word.vi}
                </span>
              </span>
              <span className={cn('shrink-0 text-xs font-medium', RATING_VI[r.rating].className)}>{RATING_VI[r.rating].label}</span>
            </div>
          ))}
        </Card>
      )}
      <Button onClick={onDone} autoFocus>
        <RotateCcw /> Về trang hôm nay
      </Button>
    </div>
  );
}

