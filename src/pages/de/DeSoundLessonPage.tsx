import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DeQuiz, type QuizResult } from '@/features/de/DeQuiz';
import { SoundCards } from '@/features/de/SoundCards';
import { useSaveDe } from '@/features/de/store';
import { soundLesson, soundQuestions } from '@/lib/de/course';
import { withPart } from '@/lib/de/progress';
import type { SoundLesson } from '@/lib/de/sounds';

/** /de/phat-am/:n — one sound lesson: listen to each card, then choose. */
export default function DeSoundLessonPage() {
  const lesson = soundLesson(Number(useParams().n));
  if (!lesson) return <Navigate to="/de/phat-am" replace />;
  return <Lesson key={lesson.n} lesson={lesson} />;
}

function Lesson({ lesson }: { lesson: SoundLesson }) {
  const [quiz, setQuiz] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [questions] = useState(() => soundQuestions(lesson, Date.now() % 100_000));
  const save = useSaveDe();
  const next = soundLesson(lesson.n + 1);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">
        Phát âm {lesson.n}: {lesson.title}
      </h1>
      {result ? (
        <Card className="space-y-4 rounded-2xl p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
          <p className="text-lg font-semibold">
            Xong! Đúng ngay lần đầu {result.firstTry}/{result.total}
          </p>
          <div className="flex justify-center gap-2">
            <Button asChild variant="outline">
              <Link to="/de">Về Hôm nay</Link>
            </Button>
            <Button asChild>
              <Link to={next ? `/de/phat-am/${next.n}` : '/de/bai/1'}>
                {next ? `Phát âm ${next.n}` : 'Vào bài 1'} <ArrowRight />
              </Link>
            </Button>
          </div>
        </Card>
      ) : quiz ? (
        <DeQuiz
          questions={questions}
          onFinish={(r) => {
            setResult(r);
            save((p) => withPart(p, `s${lesson.n}`, { score: r.firstTry, total: r.total, at: new Date().toISOString() }));
          }}
        />
      ) : (
        <>
          <SoundCards lesson={lesson} />
          <div className="flex justify-end">
            <Button size="lg" onClick={() => setQuiz(true)}>
              Bắt đầu luyện <ArrowRight />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
