import { ArrowRight, BookOpen, CheckCircle2, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ResultList } from '@/features/gapfill/ResultList';
import { useGapItems, useHskBook, useLearntWords } from '@/features/hsk/api';
import { FilledSentence } from '@/features/hsk/GapSentence';
import { learntIds } from '@/features/hsk/notebook';
import { gapToday, groupStats, PER_DAY, readGap } from '@/lib/hsk/gap';
import { todayKey } from '@/lib/roadmap/plan';
import { cn } from '@/lib/utils';

/** /zh/duc-lo: the Chinese gap-fill, laid out like the English one: results by group, and the stages of the road with their words. */
export default function ZhGapPage() {
  const [view, setView] = useState<'results' | 'parts'>('results');
  const book = useHskBook();
  const words = useLearntWords();
  const items = useGapItems();
  if (words.error || items.error) return <ErrorState error={words.error ?? items.error} onRetry={() => void Promise.all([words.refetch(), items.refetch()])} />;
  if (!book.data || !words.data || !items.data) return <Skeleton className="h-96" />;

  const today = todayKey();
  const store = readGap();
  const learnt = learntIds(words.data);
  const stats = groupStats(items.data, book.data, learnt, store, today);
  const sum = (key: 'open' | 'seen' | 'due') => stats.reduce((n, s) => n + s[key], 0);
  const task = gapToday(today, store);
  const groups = stats
    .filter((s) => s.seen)
    .map((s) => ({
      id: String(s.stage),
      name: s.title,
      rows: s.items
        .filter((it) => store.cards[it.id])
        .map((it) => ({ id: it.id, vi: it.vi, text: <FilledSentence item={it} />, right: store.cards[it.id]!.box > 0 })),
    }));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Đục lỗ tiếng Trung" description={`Mỗi ngày ${PER_DAY} câu: kéo từ vào ô trống. Câu chỉ dùng từ bạn đã biết và những từ đã học trong Sổ từ; học thêm từ thì mở thêm câu.`} />
      <section className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
        <div className="text-sm">
          <p>
            Đã gặp <b>{sum('seen')}</b>/{sum('open')} câu đang mở · đến hạn ôn <b>{sum('due')}</b>
          </p>
          <p className="text-muted-foreground">Câu sai quay lại ngày hôm sau; câu đúng ngay lần đầu quay lại sau 2 → 4 → 7 → 15 → 30 ngày.</p>
        </div>
        <Button asChild className="ml-auto" variant={task.finished ? 'outline' : 'default'}>
          <Link to="/zh/duc-lo/hom-nay">
            Bài hôm nay{task.finished ? ' (đã xong)' : ''} <ArrowRight />
          </Link>
        </Button>
      </section>
      <div className="flex gap-2 border-b pb-2">
        <Button variant={view === 'results' ? 'secondary' : 'ghost'} aria-pressed={view === 'results'} onClick={() => setView('results')}>
          Bảng kết quả
        </Button>
        <Button variant={view === 'parts' ? 'secondary' : 'ghost'} aria-pressed={view === 'parts'} onClick={() => setView('parts')}>
          Theo chặng của lộ trình
        </Button>
      </div>
      {view === 'results' ? (
        <ResultList groups={groups} lang="zh" textClass="text-lg" />
      ) : (
        <ol className="space-y-3">
          {stats.map((s) => {
            const known = s.words.filter((w) => learnt.has(w.id)).length;
            const state = known === s.words.length ? 'learned' : known ? 'learning' : 'locked';
            return (
              <li key={s.stage} className="rounded-xl border bg-card" data-testid={`stage-${s.stage}`}>
                <details open={state === 'learning'}>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2 p-4">
                    {state === 'learned' ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : state === 'learning' ? <BookOpen className="size-5 text-primary" aria-hidden /> : <Lock className="size-5 text-muted-foreground" aria-hidden />}
                    <span className="font-semibold">{s.title}</span>
                    {state === 'learning' && <Badge>Đang học</Badge>}
                    {state === 'locked' && <Badge variant="outline">Chưa mở</Badge>}
                    <span className="ml-auto text-xs text-muted-foreground">
                      mở {s.open}/{s.total} câu{s.seen > 0 && ` · đã gặp ${s.seen}`}
                      {s.wrong > 0 && ` · đang sai ${s.wrong}`}
                    </span>
                  </summary>
                  <div className="border-t p-4">
                    <p className="text-sm text-muted-foreground">
                      {s.words.length ? `Đã học ${known}/${s.words.length} từ. Từ mờ là từ chưa học: học tới đâu câu mở tới đó.` : 'Câu chỉ có những từ bạn đã biết từ trước, mở sẵn hết.'}
                    </p>
                    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1" lang="zh">
                      {s.words.map((w) => (
                        <span key={w.id} title={`${w.py} · ${w.vi}`} className={cn(!learnt.has(w.id) && 'opacity-35')}>
                          {w.hz}
                        </span>
                      ))}
                    </p>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
