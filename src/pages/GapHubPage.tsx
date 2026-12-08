import { ArrowRight, BookOpen, CheckCircle2, Circle, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/PageHeader';
import { ResultBoard } from '@/features/gapfill/ResultBoard';
import { StructureLesson } from '@/features/gapfill/GapRunner';
import { readStore, structureStats, STRUCTURES } from '@/lib/gapfill';
import { dayByDate, formatDay, todayKey } from '@/lib/roadmap/plan';

/** /cau-ngu-phap — the grammar structures of the gap-fill practice, in learning order, with progress and theory. */
export default function GapHubPage() {
  const [view, setView] = useState<'results' | 'lessons'>('results');
  const today = todayKey();
  const store = readStore();
  const stats = structureStats(store, today);
  const current = store.opened[store.opened.length - 1]?.id;
  const todayTask = dayByDate(today)?.tasks.find((t) => t.kind === 'gapfill');
  const total = STRUCTURES.reduce((n, s) => n + s.items.length, 0);
  const seen = stats.reduce((n, s) => n + s.seen, 0);
  const due = stats.reduce((n, s) => n + s.due, 0);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Writing & Speaking · câu đục lỗ"
        description="Mỗi ngày 30–40 câu: dịch từ tiếng Việt bằng cách điền collocation, chia động từ, word form vào khung câu tiếng Anh. Cấu trúc ngữ pháp mở lần lượt; câu đã học quay lại theo lịch lặp lại ngắt quãng."
      />
      <section className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
        <div className="text-sm">
          <p>
            Đã gặp <b>{seen}</b>/{total} câu · đến hạn ôn hôm nay <b>{due}</b>
          </p>
          <p className="text-muted-foreground">Câu đúng ngay lần đầu quay lại sau 2 → 4 → 7 → 15 → 30 ngày; câu sai quay lại ngày hôm sau.</p>
        </div>
        {todayTask?.href && (
          <Button asChild className="ml-auto">
            <Link to={todayTask.href}>
              Bài hôm nay <ArrowRight />
            </Link>
          </Button>
        )}
      </section>
      <div className="flex gap-2 border-b pb-2">
        <Button variant={view === 'results' ? 'secondary' : 'ghost'} aria-pressed={view === 'results'} onClick={() => setView('results')}>
          Bảng kết quả
        </Button>
        <Button variant={view === 'lessons' ? 'secondary' : 'ghost'} aria-pressed={view === 'lessons'} onClick={() => setView('lessons')}>
          Cấu trúc ngữ pháp
        </Button>
      </div>
      {view === 'results' && <ResultBoard store={store} />}
      <ol className={view === 'lessons' ? 'space-y-3' : 'hidden'}>
        {stats.map((s, i) => {
          const state = s.openedOn ? (s.structure.id === current ? 'learning' : 'learned') : 'locked';
          return (
            <li key={s.structure.id} className="rounded-xl border bg-card">
              <details open={state === 'learning'}>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 p-4">
                  {state === 'learned' ? (
                    <CheckCircle2 className="size-5 text-success" aria-hidden />
                  ) : state === 'learning' ? (
                    <BookOpen className="size-5 text-primary" aria-hidden />
                  ) : (
                    <Lock className="size-5 text-muted-foreground" aria-hidden />
                  )}
                  <span className="font-semibold">
                    {i + 1}. {s.structure.name}
                  </span>
                  {state === 'learning' && <Badge>Đang học</Badge>}
                  {state === 'locked' && <Badge variant="outline">Chưa mở</Badge>}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {s.openedOn ? `Mở ${formatDay(s.openedOn)} · ` : ''}
                    {s.seen}/{s.structure.items.length} câu · thuộc {s.mastered}
                    {s.wrong > 0 && ` · đang sai ${s.wrong}`}
                  </span>
                </summary>
                <div className="border-t p-4">
                  {state === 'locked' ? (
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Circle className="size-3.5" aria-hidden /> Mở khi đã làm hết câu của cấu trúc trước (vào ngày học kế tiếp). Bạn vẫn có thể xem trước công thức:
                    </p>
                  ) : null}
                  <StructureLesson structure={s.structure} className={state === 'locked' ? 'mt-3' : ''} />
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
