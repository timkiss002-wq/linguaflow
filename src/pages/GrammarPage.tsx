import { Blocks, CheckCircle2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { GrammarDiagram } from '@/features/grammar/GrammarDiagram';
import { TOPICS, readProgress } from '@/lib/grammar/drills';
import { cn } from '@/lib/utils';

/** Grammar topics, each a short lesson + 8 sentences to translate from Vietnamese into English. */
export default function GrammarPage() {
  const progress = useMemo(readProgress, []);
  const done = TOPICS.filter((t) => progress[t.id]).length;
  const bands = [...new Set(TOPICS.map((t) => t.band))].sort();
  return (
    <>
      <PageHeader
        title="Ngữ pháp & dịch câu"
        description="Mỗi chủ điểm: xem hình minh hoạ và công thức, rồi dịch 8 câu tiếng Việt sang tiếng Anh. Câu dịch được chấm từng từ và so với nhiều đáp án đúng. Dành cho band 4.5 → 5.5, nền để viết Task 1 và Task 2."
        actions={
          <p className="text-sm text-muted-foreground tabular-nums">
            Đã luyện <b className="text-foreground">{done}</b>/{TOPICS.length} chủ điểm
          </p>
        }
      />

      <Link
        to="/cau-svo"
        className="mb-8 flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Blocks className="size-5" aria-hidden />
        </span>
        <span className="text-sm">
          <span className="block font-semibold">Cấu trúc câu S-V-O</span>
          <span className="text-muted-foreground">Chủ ngữ, động từ, tân ngữ, bổ ngữ, trạng ngữ — 6 mẫu câu, phân tích và xếp câu theo 24 bộ từ dễ đến khó.</span>
        </span>
      </Link>

      {bands.map((band) => (
        <section key={band} className="mb-8" aria-labelledby={`band-${band}`}>
          <h2 id={`band-${band}`} className="mb-3 flex items-baseline gap-2 text-lg font-semibold">
            Band {band}
            <span className="text-sm font-normal text-muted-foreground">{band === '4.5' ? 'nền tảng — nên làm trước' : band === '5.0' ? 'câu phức hơn' : 'cần cho Writing 5.5–6.5'}</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {TOPICS.filter((t) => t.band === band).map((t) => {
              const p = progress[t.id];
              const full = p && p.best === p.total;
              return (
                <Link
                  key={t.id}
                  to={`/grammar/${t.id}`}
                  className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-topic={t.id}
                >
                  <div className="relative border-b bg-muted/40 px-6 pb-2 pt-4">
                    <GrammarDiagram kind={t.diagram} className="mx-auto max-h-28" />
                    {p && (
                      <span className={cn('absolute right-2 top-2 flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', full ? 'bg-success text-success-foreground' : 'bg-background text-foreground ring-1 ring-border')}>
                        {full && <CheckCircle2 className="size-3" aria-hidden />} {p.best}/{p.total}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <p className="font-semibold group-hover:text-primary">{t.title_vi}</p>
                    <p className="text-xs text-muted-foreground">{t.title_en}</p>
                    <p className="text-sm text-muted-foreground">{t.summary_vi}</p>
                    <p className="mt-auto pt-2 text-xs font-medium text-primary">{p ? 'Luyện lại →' : `Học & dịch ${t.items.length} câu →`}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
