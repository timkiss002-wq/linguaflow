import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSrsMode } from '@/features/hsk/api';
import { useKoCards, useSaveKoBatch } from '@/features/ko/api';
import { KoQuiz, type QuizResult } from '@/features/ko/course/KoQuiz';
import { wordCards } from '@/features/ko/course/save';
import { useKoExtra, useSaveKoExtra } from '@/features/ko/extra';
import { toUserMessage } from '@/lib/errors';
import { localDay } from '@/lib/hsk/plan';
import { grammarByKey, reviewWordQuestions, wordById, type KoWord, type Question } from '@/lib/ko/course';
import { openFixes, withFixes } from '@/lib/ko/extra';

const MAX = 20;
const FIX_MAX = 5;

/** /ko/so-cap/on — the course words due, each in three steps, and grammar questions missed on an earlier day. */
export default function KoCourseReviewPage() {
  const cards = useKoCards();
  const save = useSaveKoBatch();
  const mode = useSrsMode();
  const extra = useKoExtra();
  const saveExtra = useSaveKoExtra();
  const [run, setRun] = useState<{ words: KoWord[]; questions: Question[] } | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [opened] = useState(() => Date.now());
  if (cards.error) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!cards.data) return <Skeleton className="mx-auto h-96 max-w-2xl" />;
  const due = cards.data
    .filter((c) => Date.parse(c.due_at) <= opened)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
    .map((c) => wordById(c.word_id))
    .filter((w): w is KoWord => !!w);
  const fixes = openFixes(extra, localDay());

  const start = () => {
    const seed = Date.now() % 100_000;
    const words = due.slice(0, MAX);
    const grammar = fixes.slice(0, FIX_MAX).map((k) => grammarByKey(k, seed)).filter((q): q is Question => !!q);
    setResult(null);
    setRun({ words, questions: [...grammar, ...reviewWordQuestions(words, seed)] });
  };
  const finish = (r: QuizResult) => {
    saveExtra((x) => withFixes(x, r.asked.filter((k) => k.includes(':')), r.misses, new Date().toISOString()));
    if (run!.words.length)
      save.mutate(
        wordCards(
          run!.words.map((w) => w.id),
          r.misses,
          cards.data!,
          mode,
        ),
        { onError: (e) => toast.error(toUserMessage(e)) },
      );
    setResult(r);
    setRun(null);
  };

  if (run)
    return (
      <div className="mx-auto max-w-2xl">
        <KoQuiz questions={run.questions} onFinish={finish} />
      </div>
    );
  if (!due.length && !fixes.length)
    return (
      <EmptyState
        icon={CheckCircle2}
        title={result ? `Ôn xong · đúng ngay lần đầu ${result.firstTry}/${result.total}` : 'Không còn gì đến hạn ôn'}
        description="Từ sẽ quay lại đúng lúc bạn sắp quên."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/ko">Về Hôm nay</Link>
          </Button>
        }
      />
    );
  return (
    <Card className="mx-auto max-w-xl space-y-4 rounded-2xl p-6 text-center">
      <RotateCcw className="mx-auto size-9 text-primary" aria-hidden />
      <h1 className="text-xl font-bold">{result ? 'Xong một lượt, còn lượt nữa' : 'Ôn từ vựng TOPIK I'}</h1>
      <p className="text-muted-foreground">
        {due.length} từ đến hạn{fixes.length > 0 && ` · ${fixes.length} câu ngữ pháp từng sai`}. Mỗi từ 3 bước: chọn nghĩa → điền vào câu (hoặc nghe chọn từ) → nhìn nghĩa nhớ lại từ.
      </p>
      <Button size="lg" autoFocus onClick={start}>
        Bắt đầu ôn {due.length > 0 ? `${Math.min(due.length, MAX)} từ` : ''}
      </Button>
    </Card>
  );
}
