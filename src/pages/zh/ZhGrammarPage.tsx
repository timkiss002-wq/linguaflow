import { Lock, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useHskCards } from '@/features/hsk/api';
import { ArrangeQuiz } from '@/features/hsk/ArrangeQuiz';
import { nextWordFor, POINTS, usableOf, type GrammarSentence } from '@/lib/hsk/grammar';
import { shuffle } from '@/lib/hsk/session';
import { SEEDED, seededIds } from '@/lib/hsk/words';

const ROUND = 10;

/** /zh/ngu-phap: HSK4 grammar and sentence building, only with words the learner has already learnt. */
export default function ZhGrammarPage() {
  const book = useHskBook();
  const cards = useHskCards();
  const [round, setRound] = useState<GrammarSentence[] | null>(null);
  const failed = book.error ?? cards.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch()])} />;
  if (!book.data || !cards.data) return <Skeleton className="h-96" />;
  if (round) return <ArrangeQuiz sentences={round} onExit={() => setRound(null)} />;

  // before "Bắt đầu" the first 100 words already count as learnt
  const learnt = new Set(cards.data.length ? cards.data.map((c) => c.word_id) : seededIds(book.data));
  const all = POINTS.flatMap((p) => usableOf(p, learnt));
  const start = (list: GrammarSentence[]) => setRound(shuffle(list, Date.now() % 100_000).slice(0, ROUND));

  return (
    <div className="space-y-6">
      <PageHeader title="Ngữ pháp · Sắp xếp câu" description={`Ngữ pháp HSK4 kèm bài sắp xếp câu như phần viết của đề HSK. Câu chỉ dùng HSK1–3 và những từ bạn đã học (ít nhất ${SEEDED} từ HSK4 đầu); học thêm từ thì mở thêm câu.`} />
      <Button size="lg" onClick={() => start(all)} disabled={!all.length}>
        <Shuffle /> Luyện {Math.min(ROUND, all.length)} câu trộn ({all.length} câu đang mở)
      </Button>
      <div className="grid gap-4 lg:grid-cols-2">
        {POINTS.map((p) => {
          const open = usableOf(p, learnt);
          const waiting = nextWordFor(p, learnt);
          return (
            <Card key={p.id} className="flex flex-col gap-3 p-5" data-testid="grammar-point">
              <div>
                <h2 className="font-semibold">{p.title}</h2>
                <p className="mt-1 inline-block rounded bg-muted px-2 py-0.5 text-sm" lang="zh">
                  {p.pattern}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{p.explain}</p>
              </div>
              {open.slice(0, 2).map((s) => (
                <p key={s.zh} className="text-sm">
                  <span className="block text-lg" lang="zh">
                    {s.zh}
                  </span>
                  <span className="text-muted-foreground">{s.vi}</span>
                </p>
              ))}
              {waiting && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="size-3.5" /> Còn câu sẽ mở khi bạn học tới từ <span lang="zh">{book.data.byId.get(waiting)?.hz}</span>
                </p>
              )}
              <Button variant="outline" size="sm" className="mt-auto self-start" disabled={!open.length} onClick={() => start(open)}>
                Sắp xếp câu ({open.length})
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
