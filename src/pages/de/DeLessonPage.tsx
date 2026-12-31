import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { DeQuiz, type QuizResult } from '@/features/de/DeQuiz';
import { useDeProgress, useSaveDe } from '@/features/de/store';
import { Talk } from '@/features/de/Talk';
import { PlayButton, WordText } from '@/features/de/Word';
import { useSrsMode } from '@/features/hsk/api';
import { wordCards } from '@/features/ko/course/save';
import { COURSE, grammarQuestions, lessonByN, PART_MINUTES, PARTS, talkQuestions, wordQuestions, type DeLesson, type DePart } from '@/lib/de/course';
import { lessonOpen, nextPart, partKey, withCards, withFixes, withPart } from '@/lib/de/progress';
import { cn } from '@/lib/utils';

/** /de/bai/:n?phan=words|grammar|talk — one German lesson: three parts of about five minutes. */
export default function DeLessonPage() {
  const lesson = lessonByN(Number(useParams().n));
  const progress = useDeProgress();
  if (!lesson || !lessonOpen(progress, lesson.n)) return <Navigate to="/de" replace />;
  return <Lesson key={lesson.n} lesson={lesson} />;
}

function Lesson({ lesson }: { lesson: DeLesson }) {
  const [search, setSearch] = useSearchParams();
  const progress = useDeProgress();
  // where to start is decided once: finishing a part must not move the learner off its result
  const [first] = useState(() => nextPart(progress, lesson.n)?.id ?? 'words');
  const part = PARTS.find((p) => p.id === search.get('phan'))?.id ?? first;
  const go = (p: DePart) => setSearch({ phan: p });
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="text-xs font-medium text-muted-foreground">
          Bài {lesson.n}/{COURSE.length} · khoảng {PARTS.length * PART_MINUTES} phút
        </p>
        <h1 className="text-2xl font-bold tracking-tight">
          <span aria-hidden>{lesson.emoji}</span> <span lang="de">{lesson.title}</span> · {lesson.vi}
        </h1>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Các phần">
        {PARTS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => go(p.id)}
            className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm', part === p.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
            aria-current={part === p.id ? 'step' : undefined}
          >
            {progress.parts[partKey(lesson.n, p.id)] ? <CheckCircle2 className="size-4" aria-hidden /> : <span className="tabular-nums">{i + 1}.</span>} {p.name}
          </button>
        ))}
      </nav>
      <PartView key={`${lesson.n}:${part}`} lesson={lesson} part={part} onNext={go} />
    </div>
  );
}

function PartView({ lesson, part, onNext }: { lesson: DeLesson; part: DePart; onNext: (p: DePart) => void }) {
  const [stage, setStage] = useState<'learn' | 'quiz' | 'done'>('learn');
  const [result, setResult] = useState<QuizResult | null>(null);
  const [seed] = useState(() => Date.now() % 100_000);
  const progress = useDeProgress();
  const save = useSaveDe();
  const mode = useSrsMode();
  const info = PARTS.find((p) => p.id === part)!;
  const following = PARTS[PARTS.findIndex((p) => p.id === part) + 1];
  const again = !!progress.parts[partKey(lesson.n, part)];
  const [questions] = useState(() => (part === 'words' ? wordQuestions(lesson.words, seed) : part === 'grammar' ? grammarQuestions(lesson, seed) : talkQuestions(lesson, seed)));

  const finish = (r: QuizResult) => {
    setResult(r);
    setStage('done');
    const at = new Date().toISOString();
    save((p) => {
      let q = withPart(p, partKey(lesson.n, part), { score: r.firstTry, total: r.total, at });
      // words already in review keep their own rhythm when a lesson is practised again
      const fresh = part === 'words' ? lesson.words.map((w) => w.id).filter((id) => !p.cards[id]) : [];
      if (fresh.length) q = withCards(q, wordCards(fresh, r.misses, [], mode), at);
      if (part === 'grammar') q = withFixes(q, r.asked, r.misses, at);
      return q;
    });
  };

  if (stage === 'quiz') return <DeQuiz questions={questions} onFinish={finish} />;
  if (stage === 'done' && result) {
    const nextN = lessonByN(lesson.n + 1);
    return (
      <Card className="space-y-4 rounded-2xl p-6 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
        <p className="text-lg font-semibold">Xong phần {info.name.toLowerCase()}</p>
        <p className="text-sm text-muted-foreground">
          Đúng ngay lần đầu {result.firstTry}/{result.total}
          {part === 'words' && !again && ' · 10 từ đã vào lịch ôn'}
          {part === 'grammar' && Object.keys(result.misses).length > 0 && ' · câu sai sẽ gặp lại khi ôn tập'}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {following ? (
            <Button onClick={() => onNext(following.id)}>
              Sang {following.name.toLowerCase()} <ArrowRight />
            </Button>
          ) : (
            <>
              <Button asChild>
                <Link to="/de">Về Hôm nay</Link>
              </Button>
              {nextN && lessonOpen(progress, nextN.n) && (
                <Button asChild variant="outline">
                  <Link to={`/de/bai/${nextN.n}`}>
                    Học luôn bài {nextN.n} <ArrowRight />
                  </Link>
                </Button>
              )}
            </>
          )}
        </div>
      </Card>
    );
  }
  if (part === 'talk')
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{info.help}</p>
        <Talk lesson={lesson} onDone={() => setStage('quiz')} />
      </div>
    );
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{info.help}</p>
      {part === 'words' ? <WordCards lesson={lesson} /> : <GrammarNote lesson={lesson} />}
      <div className="flex justify-end">
        <Button size="lg" autoFocus onClick={() => setStage('quiz')}>
          {again ? 'Luyện lại' : 'Bắt đầu luyện'} <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

function WordCards({ lesson }: { lesson: DeLesson }) {
  const speech = useSpeech('de');
  const say = (t: string) => void speech.play(`w:${t}`, t, 0.85);
  return (
    <>
      {speech.error && <SpeechErrorNotice error={speech.error} language="de" />}
      <ul className="grid gap-3 sm:grid-cols-2">
        {lesson.words.map((w) => (
          <li key={w.id} className="flex gap-3 rounded-xl border bg-card p-3">
            <span className="text-3xl leading-none" aria-hidden>
              {w.pic}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-lg">
                <WordText w={w} /> <PlayButton onClick={() => say(w.de)} label={`Nghe ${w.de}`} />
              </p>
              <p className="text-sm">
                {w.vi}
                {w.plural && <span className="text-muted-foreground"> · nhiều: die {w.plural}</span>}
              </p>
              <button type="button" onClick={() => say(w.ex)} className="mt-1 text-left text-sm text-muted-foreground hover:text-foreground" aria-label={`Nghe câu ${w.ex}`}>
                <span lang="de" className="font-medium">
                  {w.ex}
                </span>{' '}
                {w.exVi}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function GrammarNote({ lesson }: { lesson: DeLesson }) {
  const speech = useSpeech('de');
  return (
    <Card className="space-y-4 rounded-2xl p-5">
      {speech.error && <SpeechErrorNotice error={speech.error} language="de" />}
      <h2 className="text-xl font-bold" lang="de">
        {lesson.pattern}
      </h2>
      <p className="leading-relaxed">{lesson.explain}</p>
      <ul className="space-y-2">
        {lesson.examples.map((e) => (
          <li key={e.de} className="flex items-start gap-2">
            <PlayButton onClick={() => void speech.play(`e:${e.de}`, e.de, 0.85)} label={`Nghe ${e.de}`} />
            <span>
              <span className="block text-lg" lang="de">
                {e.de}
              </span>
              <span className="block text-sm text-muted-foreground">{e.vi}</span>
            </span>
          </li>
        ))}
      </ul>
      {lesson.small.length > 0 && (
        <div className="border-t pt-3">
          <p className="mb-2 text-sm font-medium">Từ nhỏ hay gặp trong bài</p>
          <ul className="flex flex-wrap gap-2 text-sm">
            {lesson.small.map((s) => (
              <li key={s.de} className="rounded-lg bg-muted px-2.5 py-1">
                <b lang="de">{s.de}</b> {s.vi}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
