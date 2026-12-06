import { CheckCircle2 } from 'lucide-react';
import { useRef } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useHskCards, useHskSettings } from '@/features/hsk/api';
import { HskSession } from '@/features/hsk/HskSession';
import { nextNewInLevel, today } from '@/lib/hsk/plan';
import { LEVELS, type HskLevel } from '@/lib/hsk/words';

/**
 * /zh/hoc/on = review the words due, /zh/hoc/moi = today's new words (10 per batch);
 * /zh/hoc/moi?level=5 = new words of that level only (from the word list's "Thêm 20 từ"), back to the word list after.
 */
export default function ZhStudyPage() {
  const { kind } = useParams();
  const isNew = kind === 'moi';
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const level = LEVELS.find((l) => String(l) === params.get('level')) as HskLevel | undefined;
  const book = useHskBook();
  const cards = useHskCards();
  const settings = useHskSettings();
  // the list is fixed when the page opens, so saving a batch does not reshuffle the session
  const ids = useRef<string[] | null>(null);

  if (kind !== 'on' && kind !== 'moi') return <Navigate to="/zh" replace />;
  const failed = book.error ?? cards.error ?? settings.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch(), settings.refetch()])} />;
  if (!book.data || !cards.data || settings.data === undefined) return <Skeleton className="mx-auto h-96 max-w-2xl" />;
  if (settings.data === null) return <Navigate to="/zh" replace />;

  if (!ids.current) {
    const t = today(book.data, cards.data, settings.data);
    ids.current = isNew ? (level ? nextNewInLevel(book.data, cards.data, level, t.newLeft) : t.nextNew) : t.due;
  }
  const list = ids.current;

  if (!list.length)
    return (
      <EmptyState
        icon={CheckCircle2}
        title={isNew ? 'Đã đủ từ mới hôm nay' : 'Không còn từ nào đến hạn'}
        description={isNew ? 'Muốn học tiếp thì bấm “Mở khóa thêm” ở trang Hôm nay.' : 'Quay lại sau khi có từ đến hạn ôn.'}
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/zh">Về trang hôm nay</Link>
          </Button>
        }
      />
    );

  return <HskSession book={book.data} ids={list} cards={cards.data} isNew={isNew} onDone={() => navigate(level ? '/zh/tu-vung' : '/zh')} />;
}
