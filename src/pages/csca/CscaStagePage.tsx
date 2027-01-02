import { ArrowRight, CheckCircle2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { PracticeRun } from '@/features/csca/PracticeRun';
import { Vi, Zh } from '@/features/csca/Rich';
import { useCsca, useSaveCsca } from '@/features/csca/store';
import { WordSheet } from '@/features/csca/WordSheet';
import { useSrsMode } from '@/features/hsk/api';
import { wordCards } from '@/features/ko/course/save';
import { subjectBySlug, type CscaWord, type Part, type PartId, type Stage, type SubjectContent } from '@/lib/csca/content';
import { partKey, withAnswers, withCards, withPart } from '@/lib/csca/progress';
import { cn } from '@/lib/utils';

/** /zh/csca/:subject/:n?phan=w1|w2|q — one stage: learn ten words, use them at once, then questions like the exam's. */
export default function CscaStagePage() {
  const { subject, n } = useParams();
  const s = subjectBySlug(subject);
  const stage = s?.stages.find((x) => String(x.n) === n);
  if (!s || !stage) return <Navigate to={s ? `/zh/csca/${s.slug}` : '/zh/csca/tieng-trung'} replace />;
  return <StageView key={`${s.id}:${stage.n}`} s={s} stage={stage} />;
}

function StageView({ s, stage }: { s: SubjectContent; stage: Stage }) {
  const [search, setSearch] = useSearchParams();
  const p = useCsca();
  // decided once: finishing a part must not move the learner off its result
  const [first] = useState(() => stage.parts.find((x) => !p.parts[partKey(s.id, stage.n, x.id)]) ?? stage.parts[0]!);
  const part = stage.parts.find((x) => x.id === search.get('phan')) ?? first;
  const go = (id: PartId) => {
    setSearch({ phan: id });
    window.scrollTo?.({ top: 0 });
  };
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header>
        <p className="text-xs font-medium text-muted-foreground">
          CSCA · {s.name} · chặng {stage.n}/{s.stages.length}
        </p>
        <h1 className="text-2xl font-bold tracking-tight">
          {stage.title} {stage.zh && <span lang="zh" className="font-medium text-muted-foreground">{stage.zh}</span>}
        </h1>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Các phần">
        {stage.parts.map((x, i) => (
          <button key={x.id} type="button" onClick={() => go(x.id)} aria-current={x === part ? 'step' : undefined} className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm', x === part ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}>
            {p.parts[partKey(s.id, stage.n, x.id)] ? <CheckCircle2 className="size-4" aria-label="Đã xong" /> : <span className="tabular-nums">{i + 1}.</span>} {x.name}
          </button>
        ))}
      </nav>
      <PartView key={part.id} s={s} stage={stage} part={part} onNext={go} />
    </div>
  );
}

function PartView({ s, stage, part, onNext }: { s: SubjectContent; stage: Stage; part: Part; onNext: (id: PartId) => void }) {
  const [step, setStep] = useState<'learn' | 'do' | 'done'>(part.words ? 'learn' : 'do');
  const [result, setResult] = useState({ score: 0, total: 1 });
  const [round, setRound] = useState(() => Date.now() % 100_000);
  const save = useSaveCsca();
  const mode = useSrsMode();
  const key = partKey(s.id, stage.n, part.id);
  const end = (score: number, total: number) => {
    setResult({ score, total });
    setStep('done');
    window.scrollTo?.({ top: 0 });
  };
  const wordsDone = (misses: Record<string, number>) => {
    const at = new Date().toISOString();
    const total = part.words!.length;
    const score = total - Object.keys(misses).length;
    save((p) => {
      // words already in review keep their own rhythm when the stage is done again
      const fresh = part.words!.map((w) => w.id).filter((id) => !p.cards[id]);
      return withPart(withCards(p, wordCards(fresh, misses, [], mode), at), key, { score, total, at });
    });
    end(score, total);
  };
  const questionsDone = (first: Record<string, boolean>) => {
    const at = new Date().toISOString();
    const total = part.questions!.length;
    const score = Object.values(first).filter(Boolean).length;
    save((p) => withAnswers(withPart(p, key, { score, total, at }), first, at));
    end(score, total);
  };

  if (step === 'done') {
    const following = stage.parts[stage.parts.indexOf(part) + 1];
    const nextStage = s.stages.find((x) => x.n === stage.n + 1);
    const wrong = result.total - result.score;
    return (
      <Card className="space-y-4 rounded-2xl p-6 text-center" data-testid="csca-done">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
        <p className="text-lg font-semibold">Xong phần {part.name.toLowerCase()}</p>
        <p className="text-sm text-muted-foreground">
          Đúng ngay lần đầu {result.score}/{result.total}.{' '}
          {part.words ? '10 từ này đã vào Sổ từ CSCA và sẽ được nhắc ôn.' : wrong > 0 && `${wrong} câu sai được giữ ở Ôn từ CSCA để làm lại.`}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {following ? (
            <Button autoFocus onClick={() => onNext(following.id)}>
              Sang {following.name.toLowerCase()} <ArrowRight />
            </Button>
          ) : (
            <Button asChild autoFocus>
              <Link to={nextStage ? `/zh/csca/${s.slug}/${nextStage.n}` : `/zh/csca/${s.slug}/de-thi`}>
                {nextStage ? `Sang chặng ${nextStage.n}` : `Làm ${s.test.name.toLowerCase()}`} <ArrowRight />
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              setRound(round + 1);
              setStep(part.words ? 'learn' : 'do');
            }}
          >
            Làm lại phần này
          </Button>
        </div>
      </Card>
    );
  }
  if (part.questions) return <PracticeRun key={round} questions={part.questions} onFinish={questionsDone} />;
  if (step === 'do') return <WordSheet key={round} rows={part.rows!} seed={round} math={s.id === 'toan'} onDone={wordsDone} />;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {s.id === 'zh' ? `Nhóm từ: ${part.title}. Học 10 từ này, bấm Làm bài là danh sách ẩn đi và bạn điền chúng vào 10 câu mới.` : 'Học 10 thuật ngữ và cách chúng xuất hiện trong đề, xem công thức, rồi nối từ với nghĩa.'}
      </p>
      <WordList words={part.words!} math={s.id === 'toan'} />
      {stage.formulas.length > 0 && (
        <Card className="space-y-3 rounded-2xl p-5">
          <h2 className="font-bold">Công thức cần nhớ</h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {stage.formulas.map((f) => (
              <div key={f.zh + f.vi} className="overflow-x-auto border-b pb-3">
                <dt className="text-sm font-semibold"><span lang="zh">{f.zh}</span> · <Vi text={f.vi} /></dt>
                <dd className="mt-1 text-lg leading-10"><Vi text={f.tex} /></dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      <div className="flex justify-end">
        <Button size="lg" onClick={() => {
            setStep('do');
            window.scrollTo?.({ top: 0 });
          }}>
          Làm bài với 10 từ này <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

function WordList({ words, math }: { words: CscaWord[]; math: boolean }) {
  const speech = useSpeech('zh');
  return (
    <>
      {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}
      <ul className="grid gap-3 sm:grid-cols-2">
        {words.map((w) => (
          <li key={w.id} className="rounded-xl border bg-card p-4">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <b lang="zh" className="text-2xl">{w.hz}</b>
              <span className="text-muted-foreground">{w.py}</span>
              {w.pos && <span className="text-xs text-muted-foreground">{w.pos}</span>}
              <button type="button" className="self-center text-muted-foreground hover:text-foreground" onClick={() => void speech.play(w.id, w.hz, 0.85)} aria-label={`Nghe ${w.hz}`}>
                <Volume2 className="size-4" />
              </button>
            </p>
            <p><Vi text={w.vi} /></p>
            <p className={cn('mt-2 text-lg', math && 'leading-9')}><Zh text={w.zh} /></p>
            <p className="text-sm text-muted-foreground"><Vi text={w.ex} /></p>
          </li>
        ))}
      </ul>
    </>
  );
}
