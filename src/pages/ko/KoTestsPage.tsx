import { ArrowRight, ClipboardCheck, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PageBanner } from '@/features/hub/Hub';
import { useKoParts } from '@/features/ko/api';
import { useKoExtra } from '@/features/ko/extra';
import { PARTS } from '@/lib/ko/course';
import { levelFor, SESSIONS_PER_TEST, TESTS } from '@/lib/ko/extra';

/** /ko/de-thi — TOPIK I practice papers, one after every ten sessions. */
export default function KoTestsPage() {
  const parts = useKoParts();
  const extra = useKoExtra();
  if (parts.error) return <ErrorState error={parts.error} onRetry={() => void parts.refetch()} />;
  if (!parts.data) return <Skeleton className="h-96" />;
  const done = new Set(parts.data.map((p) => `${p.lesson}:${p.part}`));
  const sessions = (n: number) => Array.from({ length: SESSIONS_PER_TEST }, (_, i) => (n - 1) * SESSIONS_PER_TEST + i + 1).filter((l) => PARTS.every((p) => done.has(`${l}:${p.id}`))).length;
  return (
    <div className="space-y-4">
      <PageBanner icon={ClipboardCheck} tone="sky" title="Luyện đề TOPIK I" description="6 đề, mỗi đề 20 câu (8 nghe, 12 đọc) theo các dạng câu của đề thi thật, khoảng 20 phút. Đề mở khi học xong 10 buổi tương ứng, chỉ dùng từ đã học tới đó." />
      <ul className="grid gap-3 md:grid-cols-2">
        {TESTS.map((t) => {
          const have = sessions(t.n);
          const open = have === SESSIONS_PER_TEST;
          const r = extra.tests[t.n];
          const last = t.n * SESSIONS_PER_TEST;
          return (
            <li key={t.n} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-xl font-bold tabular-nums">{t.n}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Đề {t.n} · buổi {last - 9}–{last}
                </p>
                <p className="text-sm text-muted-foreground">
                  {r ? `Tốt nhất ${r.score}/${r.total}${levelFor(r.score, r.total) ? `, đạt tỉ lệ điểm cấp ${levelFor(r.score, r.total)}` : ''}` : open ? 'Chưa làm' : `Đã học ${have}/${SESSIONS_PER_TEST} buổi`}
                </p>
              </div>
              {open || r ? (
                <Button asChild size="sm" variant={r ? 'outline' : 'default'}>
                  <Link to={`/ko/de-thi/${t.n}`}>
                    {r ? 'Làm lại' : 'Làm đề'} <ArrowRight />
                  </Link>
                </Button>
              ) : (
                <Lock className="size-5 text-muted-foreground" aria-label="Chưa mở" />
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Tỉ lệ điểm chỉ để tham khảo: TOPIK I thật có 70 câu, 200 điểm, cấp 1 từ 80 điểm và cấp 2 từ 140 điểm.</p>
    </div>
  );
}
