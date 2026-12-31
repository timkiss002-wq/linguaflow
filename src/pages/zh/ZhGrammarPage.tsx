import { ArrowRight, Languages, Lock, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ResultList } from '@/features/gapfill/ResultList';
import { useHskBook, useLearntWords } from '@/features/hsk/api';
import { ArrangeRound } from '@/features/hsk/ArrangeRound';
import { learntIds } from '@/features/hsk/notebook';
import { PointNote } from '@/features/hsk/PointLesson';
import { PageBanner } from '@/features/hub/Hub';
import { arrangeToday, PER_DAY, pointsLearnt, readArrange } from '@/lib/hsk/arrange';
import { nextWordFor, POINTS, usable, usableOf, type GrammarSentence } from '@/lib/hsk/grammar';
import { shuffle } from '@/lib/hsk/session';
import { todayKey } from '@/lib/roadmap/plan';

const ROUND = 10;

/** /zh/ngu-phap: every grammar point with its sentences to put in order, and the results so far. */
export default function ZhGrammarPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const [round, setRound] = useState<GrammarSentence[] | null>(null);
  const [view, setView] = useState<'points' | 'results'>('points');
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!book.data || !words.data) return <Skeleton className="h-96" />;
  if (round) return <ArrangeRound sentences={round} onExit={() => setRound(null)} />;

  const learnt = learntIds(words.data);
  const all = POINTS.flatMap((p) => usableOf(p, learnt));
  const start = (list: GrammarSentence[]) => setRound(shuffle(list, Date.now() % 100_000).slice(0, ROUND));
  const store = readArrange();
  const done = pointsLearnt(store);
  const today = arrangeToday(todayKey(), store);
  const groups = POINTS.map((p) => ({
    id: p.id,
    name: p.title,
    rows: p.sentences.filter((s) => store.cards[s.id]).map((s) => ({ id: s.id, vi: s.vi, text: s.zh, right: store.cards[s.id]!.box > 0 })),
  })).filter((g) => g.rows.length);

  return (
    <div className="space-y-6">
      <PageBanner
        icon={Languages}
        tone="violet"
        title="Ngữ pháp · Sắp xếp câu"
        description={`Mỗi ngày một điểm ngữ pháp và ${PER_DAY} câu xếp bằng kéo thả, như phần viết của đề HSK. Câu chỉ dùng từ bạn đã biết và những từ đã học trong Sổ từ; học thêm từ thì mở thêm câu.`}
        aside={`Đã học ${done.size}/${POINTS.length} điểm · ${all.length} câu đang mở`}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="lg" asChild variant={today.finished ? 'outline' : 'default'}>
          <Link to="/zh/ngu-phap/hom-nay">
            Bài hôm nay{today.finished ? ' (đã xong)' : ''} <ArrowRight />
          </Link>
        </Button>
        <Button size="lg" variant="outline" onClick={() => start(all)} disabled={!all.length}>
          <Shuffle /> Luyện {Math.min(ROUND, all.length)} câu trộn
        </Button>
      </div>
      <div className="flex gap-2 border-b pb-2">
        <Button variant={view === 'points' ? 'secondary' : 'ghost'} aria-pressed={view === 'points'} onClick={() => setView('points')}>
          {POINTS.length} điểm ngữ pháp
        </Button>
        <Button variant={view === 'results' ? 'secondary' : 'ghost'} aria-pressed={view === 'results'} onClick={() => setView('results')}>
          Bảng kết quả
        </Button>
      </div>
      {view === 'results' ? (
        <ResultList groups={groups} lang="zh" textClass="text-lg" />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {POINTS.map((p) => {
            const open = usableOf(p, learnt);
            const waiting = nextWordFor(p, learnt);
            const example = p.examples.find((e) => usable(e, learnt));
            return (
              <Card key={p.id} className="flex flex-col overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:shadow-lift" data-testid="grammar-point">
                <div className="border-b bg-accent px-5 py-4 text-center">
                  <p className="text-base font-semibold text-accent-foreground" lang="zh">
                    {p.pattern}
                  </p>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h2 className="flex flex-wrap items-center gap-2 font-semibold">
                      {p.title}
                      {done.has(p.id) && <Badge variant="secondary">Đã học</Badge>}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">{p.explain}</p>
                  </div>
                  <PointNote point={p} />
                  {example && (
                    <p className="text-sm">
                      <span className="block text-lg" lang="zh">
                        {example.zh}
                      </span>
                      <span className="text-muted-foreground">{example.vi}</span>
                    </p>
                  )}
                  {waiting && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Lock className="size-3.5" /> Còn câu sẽ mở khi bạn học tới từ <span lang="zh">{book.data.byId.get(waiting)?.hz}</span>
                    </p>
                  )}
                  <Button variant="outline" size="sm" className="mt-auto self-start" disabled={!open.length} onClick={() => start(open)}>
                    Sắp xếp câu ({open.length})
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
