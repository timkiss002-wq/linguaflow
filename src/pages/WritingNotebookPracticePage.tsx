import { ArrowLeft, Keyboard } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useWritingSentences } from '@/features/writingnotebook/api';
import { buildRound } from '@/features/writingnotebook/logic';
import { WritingPractice } from '@/features/writingnotebook/WritingPractice';

export default function WritingNotebookPracticePage() {
  const list = useWritingSentences();
  const [params] = useSearchParams();
  const [round, setRound] = useState(0);
  const ids = params.get('ids')?.split(',').filter(Boolean);

  const back = (
    <Button variant="ghost" size="sm" asChild className="-ml-2 mb-4">
      <Link to="/writing-notebook">
        <ArrowLeft /> Sổ từ writing
      </Link>
    </Button>
  );

  if (list.isError) return (<>{back}<ErrorState error={list.error} onRetry={() => list.refetch()} /></>);
  if (list.isPending) return (<>{back}<Skeleton className="mx-auto h-96 max-w-2xl" /></>);

  // The chosen ids only for the first round; "Luyện tiếp" goes on with whatever needs practice most.
  const queue = buildRound(list.data, { ids: round === 0 ? ids : undefined });

  return (
    <>
      {back}
      <h1 className="sr-only">Luyện Sổ từ writing</h1>
      {queue.length === 0 ? (
        <EmptyState
          icon={Keyboard}
          title="Chưa có câu nào để luyện"
          description="Thêm câu vào Sổ từ writing trước (câu tiếng Anh phải chứa nguyên cụm từ)."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link to="/writing-notebook">Về Sổ từ writing</Link>
            </Button>
          }
        />
      ) : (
        <WritingPractice key={round} queue={queue} onRestart={() => setRound((r) => r + 1)} />
      )}
    </>
  );
}
