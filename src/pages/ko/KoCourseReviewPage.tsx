import { CheckCircle2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useSrsMode } from '@/features/hsk/api';
import { useKoCards, useSaveKoBatch } from '@/features/ko/api';
import { KoQuiz, type QuizResult } from '@/features/ko/course/KoQuiz';
import { wordCards } from '@/features/ko/course/save';
import { toUserMessage } from '@/lib/errors';
import { isCourseId, wordById, wordQuestions, type KoWord } from '@/lib/ko/course';

const MAX = 30;

/** /ko/so-cap/on — the course words due for review (up to 30): choose the meaning, then type or choose the word. */
export default function KoCourseReviewPage() {
  const cards = useKoCards();
  const save = useSaveKoBatch();
  const mode = useSrsMode();
  const words = useRef<KoWord[] | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  if (cards.error) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!cards.data) return <Skeleton className="mx-auto h-96 max-w-2xl" />;
  if (!words.current) {
    const now = Date.now();
    words.current = cards.data
      .filter((c) => isCourseId(c.word_id) && Date.parse(c.due_at) <= now)
      .sort((a, b) => a.due_at.localeCompare(b.due_at))
      .slice(0, MAX)
      .map((c) => wordById(c.word_id))
      .filter((w): w is KoWord => !!w);
  }
  const list = words.current;
  if (!list.length || result)
    return (
      <EmptyState
        icon={CheckCircle2}
        title={result ? `Ôn xong ${list.length} từ · đúng ngay lần đầu ${result.firstTry}/${result.total}` : 'Không còn từ nào đến hạn ôn'}
        description="Quay lại vào ngày mai, hoặc học phần tiếp theo."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/ko/so-cap">Về lộ trình TOPIK I</Link>
          </Button>
        }
      />
    );
  // review: choose the meaning, then recall the word (round 2 of the lesson practice is skipped)
  const all = wordQuestions(list, Date.now() % 100_000);
  const qs = [...all.slice(0, list.length), ...all.slice(list.length * 2)];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-bold">Ôn từ vựng TOPIK I · {list.length} từ</h1>
      <KoQuiz
        questions={qs}
        onFinish={(r) => {
          setResult(r);
          save.mutate(
            wordCards(
              list.map((w) => w.id),
              r.misses,
              cards.data!,
              mode,
            ),
            { onError: (e) => toast.error(toUserMessage(e)) },
          );
        }}
      />
    </div>
  );
}
