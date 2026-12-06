import { ArrowLeft, Keyboard } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useHskCards, useHskReviewInputs } from '@/features/hsk/api';
import { ZhTypingPractice } from '@/features/hsk/ZhTypingPractice';
import { buildQueue, type TypingState } from '@/lib/hsk/typing';

/**
 * /zh/tu-vung/luyen — "Luyện gõ từ": 15 words a round from the words already started, those most likely forgotten
 * (forgetting curve), in random order
 * (ticked words with ?ids=, up to 50). "Luyện tiếp" carries on with the normal queue.
 */
export default function ZhTypingPage() {
  const book = useHskBook();
  const cards = useHskCards();
  const rows = useHskReviewInputs();
  const [params] = useSearchParams();
  const [round, setRound] = useState(0);
  const [seed] = useState(() => Date.now() % 1_000_000);
  const ids = params.get('ids')?.split(',').filter(Boolean);
  const state = useMemo(() => new Map<string, TypingState>((rows.data ?? []).map((r) => [r.word_id, r])), [rows.data]);

  const back = (
    <Button variant="ghost" size="sm" asChild className="-ml-2 mb-4">
      <Link to="/zh/tu-vung">
        <ArrowLeft /> Sổ từ
      </Link>
    </Button>
  );
  const failed = book.error ?? cards.error ?? rows.error;
  if (failed) return (<>{back}<ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch(), rows.refetch()])} /></>);
  if (!book.data || !cards.data || !rows.data) return (<>{back}<Skeleton className="mx-auto h-96 max-w-xl" /></>);

  // the notebook = words already started; picked words may be any word of the list
  const started = new Set(cards.data.map((c) => c.word_id));
  const pool = round === 0 && ids?.length ? book.data.all : book.data.all.filter((w) => started.has(w.id));
  const reviewInfo = new Map(cards.data.map((c) => [c.word_id, c]));
  const queue = buildQueue(pool, state, { ids: round === 0 ? ids : undefined, cards: reviewInfo, seed: seed + round });

  return (
    <>
      {back}
      <h1 className="sr-only">Luyện gõ từ</h1>
      {queue.length === 0 ? (
        <EmptyState
          icon={Keyboard}
          title="Chưa có từ để luyện gõ"
          description={started.size === 0 ? 'Học vài từ ở trang Hôm nay trước.' : 'Các từ đã học vẫn còn nhớ tốt (trên 80%). Quay lại sau, khi độ nhớ giảm, chúng sẽ hiện ở đây.'}
          action={
            <Button variant="outline" size="sm" asChild>
              <Link to="/zh/tu-vung">Về sổ từ</Link>
            </Button>
          }
        />
      ) : (
        <ZhTypingPractice key={round} queue={queue} state={state} onRestart={() => setRound((r) => r + 1)} />
      )}
    </>
  );
}
