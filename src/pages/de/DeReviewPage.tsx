import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DeQuiz, type QuizResult } from '@/features/de/DeQuiz';
import { useDeProgress, useSaveDe } from '@/features/de/store';
import { useSrsMode } from '@/features/hsk/api';
import { wordCards } from '@/features/ko/course/save';
import { grammarByKey, REVIEW_MAX, wordById, wordQuestions, type DeWord, type Question } from '@/lib/de/course';
import { dueCards, learntCards, openFixes, withCards, withFixes } from '@/lib/de/progress';
import { localDay } from '@/lib/hsk/plan';

const FIX_MAX = 5;

/** /de/on-tap — the words due, each in three steps like the English review, and grammar questions missed on an earlier day. */
export default function DeReviewPage() {
  const p = useDeProgress();
  const save = useSaveDe();
  const mode = useSrsMode();
  const [run, setRun] = useState<{ words: DeWord[]; questions: Question[] } | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const due = dueCards(p);
  const fixes = openFixes(p, localDay());

  const start = () => {
    const seed = Date.now() % 100_000;
    const words = due.slice(0, REVIEW_MAX).map((c) => wordById(c.word_id)!);
    const grammar = fixes.slice(0, FIX_MAX).map((k) => grammarByKey(k, seed)).filter((q): q is Question => !!q);
    setResult(null);
    setRun({ words, questions: [...grammar, ...(words.length ? wordQuestions(words, seed) : [])] });
  };
  const finish = (r: QuizResult) => {
    const at = new Date().toISOString();
    save((old) => {
      const cards = wordCards(run!.words.map((w) => w.id), r.misses, Object.values(old.cards), mode);
      return withFixes(withCards(old, cards, at), r.asked.filter((k) => k.includes(':')), r.misses, at);
    });
    setResult(r);
    setRun(null);
  };

  if (run)
    return (
      <div className="mx-auto max-w-2xl">
        <DeQuiz questions={run.questions} onFinish={finish} />
      </div>
    );
  if (!due.length && !fixes.length)
    return (
      <EmptyState
        icon={CheckCircle2}
        title={result ? `Ôn xong · đúng ngay lần đầu ${result.firstTry}/${result.total}` : 'Không còn gì đến hạn ôn'}
        description={learntCards(p).length ? 'Từ sẽ quay lại đúng lúc bạn sắp quên.' : 'Học xong bài 1, các từ của bài sẽ vào đây.'}
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/de">Về Hôm nay</Link>
          </Button>
        }
      />
    );
  return (
    <Card className="mx-auto max-w-xl space-y-4 rounded-2xl p-6 text-center">
      <RotateCcw className="mx-auto size-9 text-primary" aria-hidden />
      <h1 className="text-xl font-bold">{result ? 'Xong một lượt, còn lượt nữa' : 'Ôn tập tiếng Đức'}</h1>
      <p className="text-muted-foreground">
        {due.length} từ đến hạn{fixes.length > 0 && ` · ${fixes.length} câu ngữ pháp từng sai`}. Mỗi từ 3 bước: chọn nghĩa → chọn der / die / das → nhìn nghĩa gõ lại.
      </p>
      <Button size="lg" autoFocus onClick={start}>
        Bắt đầu ôn {due.length > 0 ? `${Math.min(due.length, REVIEW_MAX)} từ` : ''}
      </Button>
    </Card>
  );
}
