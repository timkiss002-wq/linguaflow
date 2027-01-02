import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, ListChecks, PenLine, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSpeech } from '@/features/audio/useSpeech';
import { McqRunner } from '@/features/daily/McqRunner';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { bookTask, exercisesFor, hrefOf } from '@/lib/book';
import { STRUCTURES, movedTopic, quizItems, quizTask, rewriteItems, rewriteTask, structureById, type Structure } from '@/lib/grammar/structures';
import { practiceOf, savePractice } from '@/lib/practice/results';
import { cn } from '@/lib/utils';

/** /grammar/:topicId — one structure: how it is built, where it is used, usual mistakes, then its two exercises. */
export default function StructurePage() {
  const { topicId } = useParams();
  const s = structureById(topicId);
  if (s) return <Page key={s.id} s={s} />;
  const moved = movedTopic(topicId);
  return <Navigate to={moved ? `/grammar/${moved}` : '/grammar'} replace />;
}

type Practice = 'quiz' | 'rewrite';

function Page({ s }: { s: Structure }) {
  const at = STRUCTURES.indexOf(s);
  const before = STRUCTURES[at - 1];
  const after = STRUCTURES[at + 1];
  const { play, defaultRate } = useSpeech('en');
  const [practice, setPractice] = useState<Practice>('quiz');
  /** another go at the questions */
  const [go, setGo] = useState(0);
  const [, setSaved] = useState(0);
  const save = (task: string) => (score: number, total: number, passed: boolean) => {
    savePractice(task, score, total, passed);
    setSaved((n) => n + 1);
  };
  const tabs = [
    { id: 'quiz' as const, name: 'Trắc nghiệm', icon: ListChecks, n: s.quiz.length, best: practiceOf(quizTask(s.id)) },
    { id: 'rewrite' as const, name: 'Viết lại câu', icon: PenLine, n: s.rewrite.length, best: practiceOf(rewriteTask(s.id)) },
  ];
  const inBook = exercisesFor(s.id);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-3">
        <Link to="/grammar?xem=cau-truc" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
          <ArrowLeft className="size-3.5" aria-hidden /> Các cấu trúc IELTS
        </Link>
        <header className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            Cấu trúc {at + 1}/{STRUCTURES.length} · <span lang="en">{s.en}</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{s.name}</h1>
          <p className="flex flex-wrap gap-1.5">
            {s.uses.map((u) => (
              <Badge key={u} variant="accent">
                {u}
              </Badge>
            ))}
          </p>
        </header>
      </div>

      <section aria-labelledby="formula" className="space-y-3">
        <h2 id="formula" className="text-lg font-semibold">
          Công thức
        </h2>
        <ul className="divide-y rounded-2xl border bg-card shadow-soft">
          {s.formulas.map((f) => (
            <li key={f} className="px-5 py-3 font-medium">
              {f}
            </li>
          ))}
        </ul>
        <ul className="grid gap-3 md:grid-cols-3">
          {s.examples.map((x) => (
            <li key={x.en} className="flex flex-col rounded-xl border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground">{x.use}</p>
              <p className="mt-1 font-medium leading-relaxed" lang="en">
                {x.en}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{x.vi}</p>
              <Button type="button" size="sm" variant="ghost" className="-mb-1 -ml-2 mt-auto self-start" onClick={() => void play(x.en, x.en, defaultRate)}>
                <Volume2 /> Nghe
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mistakes" className="space-y-3">
        <h2 id="mistakes" className="text-lg font-semibold">
          Lỗi hay gặp
        </h2>
        <ul className="divide-y rounded-2xl border bg-card shadow-soft">
          {s.mistakes.map((m) => (
            <li key={m.wrong} className="space-y-1 px-5 py-3.5">
              <p className="flex gap-2" lang="en">
                <X className="mt-1 size-4 shrink-0 text-destructive" aria-label="Sai" />
                <span className="text-muted-foreground line-through decoration-destructive/60">{m.wrong}</span>
              </p>
              <p className="flex gap-2 font-medium" lang="en">
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-success" aria-label="Đúng" /> {m.right}
              </p>
              <p className="pl-6 text-sm text-muted-foreground">{m.why}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="practice" className="space-y-4">
        <h2 id="practice" className="text-lg font-semibold">
          Luyện tập
        </h2>
        <div className="grid grid-cols-2 gap-3" role="group" aria-label="Chọn bài luyện">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={practice === t.id}
              onClick={() => setPractice(t.id)}
              className={cn('flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', practice === t.id ? 'border-primary ring-1 ring-primary' : 'hover:border-primary/50')}
            >
              <t.icon className={cn('size-5 shrink-0', practice === t.id ? 'text-primary' : 'text-muted-foreground')} aria-hidden />
              <span className="min-w-0">
                <span className="block font-semibold leading-tight">{t.name}</span>
                <span className="text-sm tabular-nums text-muted-foreground">{t.best ? `Cao nhất ${t.best.best}/${t.best.total}` : `${t.n} câu`}</span>
              </span>
            </button>
          ))}
        </div>
        {practice === 'quiz' ? (
          <McqRunner
            key={go}
            items={quizItems(s)}
            doneText="Đạt yêu cầu."
            onFinish={save(quizTask(s.id))}
            extra={
              <>
                <Button onClick={() => setPractice('rewrite')}>Sang Viết lại câu</Button>
                <Button variant="ghost" onClick={() => setGo((n) => n + 1)}>
                  Làm lại từ đầu
                </Button>
              </>
            }
          />
        ) : (
          <WriteRunner
            items={rewriteItems(s)}
            mode="rewrite"
            heading="Viết lại câu"
            storageKey={rewriteTask(s.id)}
            next={after ? { to: `/grammar/${after.id}`, label: after.name } : { to: '/grammar?xem=cau-truc', label: 'Các cấu trúc IELTS' }}
            onFinish={(score, total, _answers, passed) => save(rewriteTask(s.id))(score, total, passed)}
          />
        )}
      </section>

      {inBook.length > 0 && (
        <section aria-labelledby="in-book" className="space-y-3">
          <h2 id="in-book" className="text-lg font-semibold">
            Bài trong sách có cấu trúc này
          </h2>
          <ul className="flex flex-wrap gap-2">
            {inBook.map((e) => {
              const best = practiceOf(bookTask(e.id));
              return (
                <li key={e.id}>
                  <Link to={hrefOf(e)} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm hover:border-primary/50 hover:bg-accent/60">
                    <b className="tabular-nums">{e.id}</b> {e.kind}
                    {best && <CheckCircle2 className="size-4 text-success" aria-label="Đã làm" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <footer className="space-y-4 border-t pt-4 text-sm">
        <p className="text-muted-foreground">
          Cấu trúc theo bài của ZIM:{' '}
          <a href={s.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
            {s.source.title} <ExternalLink className="size-3.5" aria-hidden />
          </a>
          . Câu luyện do LinguaFlow soạn.
        </p>
        <nav className="flex justify-between gap-3" aria-label="Cấu trúc trước và sau">
          {before ? (
            <Link to={`/grammar/${before.id}`} className="inline-flex items-center gap-1 text-primary hover:underline">
              <ArrowLeft className="size-3.5 shrink-0" aria-hidden /> {before.name}
            </Link>
          ) : (
            <span />
          )}
          {after && (
            <Link to={`/grammar/${after.id}`} className="inline-flex items-center gap-1 text-right text-primary hover:underline">
              {after.name} <ArrowRight className="size-3.5 shrink-0" aria-hidden />
            </Link>
          )}
        </nav>
      </footer>
    </div>
  );
}
