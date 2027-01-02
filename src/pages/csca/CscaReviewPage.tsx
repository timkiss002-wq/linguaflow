import { CheckCircle2, ListX, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PracticeRun } from '@/features/csca/PracticeRun';
import { useCsca, useSaveCsca } from '@/features/csca/store';
import { WordReview } from '@/features/csca/WordReview';
import { useSrsMode } from '@/features/hsk/api';
import { wordCards } from '@/features/ko/course/save';
import { questionById, reviewQuestions, wordById, type CscaQuestion, type CscaWord, type ReviewQuestion } from '@/lib/csca/content';
import { dueCsca, openFixes, withAnswers, withCards } from '@/lib/csca/progress';
import { BATCH } from '@/lib/hsk/plan';

type Run = { kind: 'words'; words: CscaWord[]; questions: ReviewQuestion[] } | { kind: 'fixes'; questions: CscaQuestion[] };

/** /zh/csca/on-tu — CSCA words due for review, and the exam questions missed before. */
export default function CscaReviewPage() {
  const p = useCsca();
  const save = useSaveCsca();
  const mode = useSrsMode();
  const [run, setRun] = useState<Run | null>(null);
  const [note, setNote] = useState('');
  const due = dueCsca(p).flatMap((c) => wordById(c.word_id) ?? []);
  const fixes = openFixes(p).flatMap((id) => questionById(id) ?? []);

  if (run?.kind === 'words')
    return (
      <WordReview
        questions={run.questions}
        onFinish={(misses) => {
          const at = new Date().toISOString();
          save((old) => withCards(old, wordCards(run.words.map((w) => w.id), misses, Object.values(old.cards), mode), at));
          setNote(`Xong ${run.words.length} từ, nhớ ngay ${run.words.filter((w) => !misses[w.id]).length} từ.`);
          setRun(null);
        }}
      />
    );
  if (run)
    return (
      <div className="mx-auto max-w-4xl">
        <PracticeRun
          questions={run.questions}
          onFinish={(first) => {
            save((old) => withAnswers(old, first, new Date().toISOString()));
            setNote(`Xong ${run.questions.length} câu, đúng ngay ${Object.values(first).filter(Boolean).length} câu.`);
            setRun(null);
          }}
        />
      </div>
    );
  if (!due.length && !fixes.length)
    return (
      <EmptyState
        icon={CheckCircle2}
        title={note || 'Không còn gì cần ôn'}
        description={Object.keys(p.cards).length ? 'Từ CSCA sẽ quay lại đúng lúc bạn sắp quên.' : 'Học xong 10 từ đầu tiên của một chặng, các từ đó sẽ vào đây.'}
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/zh/csca/tieng-trung">Về các chặng</Link>
          </Button>
        }
      />
    );
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {note && <p className="text-center font-medium text-success" role="status">{note}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col items-center gap-3 rounded-2xl p-6 text-center">
          <RotateCcw className="size-8 text-primary" aria-hidden />
          <h1 className="text-lg font-bold">{due.length} từ đến hạn</h1>
          <p className="text-sm text-muted-foreground">Mỗi lượt {BATCH} từ, mỗi từ 3 bước: nhìn chữ chọn nghĩa → điền vào câu → nhìn nghĩa gõ lại chữ.</p>
          <Button
            className="mt-auto"
            disabled={!due.length}
            onClick={() => {
              const words = due.slice(0, BATCH);
              setRun({ kind: 'words', words, questions: reviewQuestions(words, Date.now() % 100_000) });
            }}
          >
            Ôn {Math.min(BATCH, due.length)} từ
          </Button>
        </Card>
        <Card className="flex flex-col items-center gap-3 rounded-2xl p-6 text-center">
          <ListX className="size-8 text-primary" aria-hidden />
          <h2 className="text-lg font-bold">{fixes.length} câu từng sai</h2>
          <p className="text-sm text-muted-foreground">Câu dạng đề làm sai ở các chặng và đề thi. Đúng ngay lần đầu thì câu rời khỏi danh sách.</p>
          <Button className="mt-auto" variant={due.length ? 'outline' : 'default'} disabled={!fixes.length} onClick={() => setRun({ kind: 'fixes', questions: fixes.slice(0, BATCH) })}>
            Làm lại {Math.min(BATCH, fixes.length)} câu
          </Button>
        </Card>
      </div>
    </div>
  );
}
