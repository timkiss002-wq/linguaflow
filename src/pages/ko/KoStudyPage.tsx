import { CheckCircle2 } from 'lucide-react';
import { useRef } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useKoCards } from '@/features/ko/api';
import { KoSession } from '@/features/ko/KoSession';
import { isCourseId } from '@/lib/ko/course';
import { LESSONS, lessonItems } from '@/lib/ko/hangul';

/** /ko/hoc/on = review what is due; /ko/hoc/bai-3 = lesson 3 (opens once the lessons before it are learnt). */
export default function KoStudyPage() {
  const { kind = '' } = useParams();
  const navigate = useNavigate();
  const cards = useKoCards();
  const ids = useRef<string[] | null>(null);
  const lesson = /^bai-(\d)$/.exec(kind)?.[1];
  const n = lesson ? Number(lesson) : null;

  if (kind !== 'on' && !(n && LESSONS.some((l) => l.n === n))) return <Navigate to="/ko" replace />;
  if (cards.error) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!cards.data) return <Skeleton className="mx-auto h-96 max-w-2xl" />;

  const started = new Set(cards.data.map((c) => c.word_id));
  if (n && LESSONS.some((l) => l.n < n && !lessonItems(l.n).every((i) => started.has(i.id)))) return <Navigate to="/ko" replace />;
  if (!ids.current) {
    const now = Date.now();
    ids.current = n
      ? lessonItems(n).map((i) => i.id)
      : cards.data
          .filter((c) => !isCourseId(c.word_id) && Date.parse(c.due_at) <= now)
          .sort((a, b) => a.due_at.localeCompare(b.due_at))
          .map((c) => c.word_id);
  }
  if (!ids.current.length)
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Không còn chữ nào đến hạn"
        description="Quay lại sau, hoặc học bài tiếp theo."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/ko">Về trang hôm nay</Link>
          </Button>
        }
      />
    );
  // a lesson already learnt is practised again as a review (no preview)
  const isNew = Boolean(n) && ids.current.some((id) => !started.has(id));
  return <KoSession ids={ids.current} cards={cards.data} isNew={isNew} onDone={() => navigate('/ko')} />;
}
