import { ArrowLeft, ArrowRight, BookOpen, Clock } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Blocks } from '@/features/book/Rich';
import { Worksheet } from '@/features/book/Worksheet';
import { EXERCISES, answerCount, bookTask, countLabel, exerciseById, hrefOf, unitOf, type Exercise } from '@/lib/book';
import { structureById } from '@/lib/grammar/structures';
import { practiceOf } from '@/lib/practice/results';

/** /grammar/sach/:exerciseId — one exercise of the coursebook, with the same number as in the PDF. */
export default function BookExercisePage() {
  const ex = exerciseById(useParams().exerciseId);
  if (!ex)
    return (
      <EmptyState
        icon={BookOpen}
        title="Không có bài này"
        action={
          <Button asChild variant="outline">
            <Link to="/grammar?xem=sach">Xem các bài trong sách</Link>
          </Button>
        }
      />
    );
  if (ex.reading) return <Navigate to={hrefOf(ex)} replace />;
  return <Page key={ex.id} ex={ex} />;
}

function Page({ ex }: { ex: Exercise }) {
  const unit = unitOf(ex.id);
  const at = EXERCISES.indexOf(ex);
  const before = EXERCISES[at - 1];
  const after = EXERCISES[at + 1];
  const count = answerCount(ex);
  // drawn again when a score is kept, so the best one is always the latest
  const [, setSaved] = useState(0);
  const best = count ? practiceOf(bookTask(ex.id)) : undefined;
  const structures = (ex.structures ?? []).flatMap((id) => structureById(id) ?? []);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/grammar?xem=sach#${unit.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> {unit.name}: {unit.title}
      </Link>
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          Bài {ex.id}. <span lang="en">{ex.title}</span>
        </h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <Badge variant="secondary">{ex.kind}</Badge>
          {count > 0 && <span className="tabular-nums">{countLabel(ex)}</span>}
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="size-3.5" aria-hidden /> {ex.minutes} phút
          </span>
          {best && (
            <span className="font-medium tabular-nums text-foreground">
              Điểm cao nhất {best.best}/{best.total}
            </span>
          )}
        </p>
        <p className="text-[15px] leading-relaxed">{ex.ask}</p>
      </header>

      {ex.intro && <Blocks blocks={ex.intro} className="text-[15px]" />}
      <Worksheet
        ex={ex}
        onSaved={() => setSaved((n) => n + 1)}
        next={
          after && (
            <Button asChild variant="outline">
              <Link to={hrefOf(after)}>
                Bài {after.id} <ArrowRight />
              </Link>
            </Button>
          )
        }
      />

      <footer className="space-y-3 border-t pt-4 text-sm">
        {structures.length > 0 && (
          <p>
            <span className="text-muted-foreground">Cấu trúc trong bài: </span>
            {structures.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ', '}
                <Link to={`/grammar/${s.id}`} className="text-primary hover:underline">
                  {s.name}
                </Link>
              </span>
            ))}
          </p>
        )}
        <nav className="flex justify-between gap-3" aria-label="Bài trước và bài sau">
          {before ? (
            <Link to={hrefOf(before)} className="inline-flex items-center gap-1 text-primary hover:underline">
              <ArrowLeft className="size-3.5" aria-hidden /> Bài {before.id}
            </Link>
          ) : (
            <span />
          )}
          {after && (
            <Link to={hrefOf(after)} className="inline-flex items-center gap-1 text-right text-primary hover:underline">
              Bài {after.id}. {after.title} <ArrowRight className="size-3.5 shrink-0" aria-hidden />
            </Link>
          )}
        </nav>
      </footer>
    </div>
  );
}
