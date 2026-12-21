import { ArrowRight, CheckCircle2, Eye, EyeOff, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useSrsMode } from '@/features/hsk/api';
import { useKoCards, useKoParts, useSaveKoBatch, useSaveKoPart } from '@/features/ko/api';
import { KoQuiz, type QuizResult } from '@/features/ko/course/KoQuiz';
import { wordCards } from '@/features/ko/course/save';
import { toUserMessage } from '@/lib/errors';
import { COURSE, grammarQuestions, lessonByN, PART_MINUTES, PARTS, reviewQuestions, sessionDate, talkQuestions, wordQuestions, type KoLesson, type KoPart } from '@/lib/ko/course';
import { cn } from '@/lib/utils';

/** /ko/so-cap/buoi-:n?phan=words|grammar|talk|review — one session of the TOPIK I course. */
const dateLabel = (d: Date) => `${['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
export default function KoLessonPage() {
  const { lesson: slug = '' } = useParams();
  const lesson = lessonByN(Number(/^(?:buoi|bai)-(\d+)$/.exec(slug)?.[1] ?? NaN));
  const [search, setSearch] = useSearchParams();
  const parts = useKoParts();
  if (!lesson) return <Navigate to="/ko/so-cap" replace />;
  if (parts.error) return <ErrorState error={parts.error} onRetry={() => void parts.refetch()} />;
  if (!parts.data) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  const done = new Map(parts.data.filter((p) => p.lesson === lesson.n).map((p) => [p.part, p]));
  const part = (search.get('phan') as KoPart | null) ?? PARTS.find((p) => !done.has(p.id))?.id ?? 'words';

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="text-xs font-medium text-muted-foreground">TOPIK I · Buổi {lesson.n}/{COURSE.length} · {dateLabel(sessionDate(lesson.n))}</p>
        <h1 className="text-2xl font-bold tracking-tight">
          <span lang="ko">{lesson.title}</span> · {lesson.vi}
        </h1>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Các phần">
        {PARTS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSearch({ phan: p.id })}
            className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm', part === p.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
            aria-current={part === p.id ? 'step' : undefined}
          >
            {done.has(p.id) ? <CheckCircle2 className="size-4" aria-hidden /> : <span className="tabular-nums">{i + 1}.</span>} {p.name} <span className="text-xs opacity-70">{PART_MINUTES}′</span>
          </button>
        ))}
      </nav>
      <PartView key={`${lesson.n}:${part}`} lesson={lesson} part={part} doneBefore={done.has(part)} onNext={(p) => setSearch({ phan: p })} />
    </div>
  );
}

function PartView({ lesson, part, doneBefore, onNext }: { lesson: KoLesson; part: KoPart; doneBefore: boolean; onNext: (p: KoPart) => void }) {
  const [stage, setStage] = useState<'learn' | 'quiz' | 'done'>('learn');
  const [result, setResult] = useState<QuizResult | null>(null);
  const [seed] = useState(() => Date.now() % 100_000);
  const cards = useKoCards();
  const saveCards = useSaveKoBatch();
  const savePart = useSaveKoPart();
  const mode = useSrsMode();
  const speech = useSpeech('ko');
  const say = (t: string, rate = 0.8) => void speech.play(`ko:${t}`, t, rate);
  const info = PARTS.find((p) => p.id === part)!;
  const nextPart = PARTS[PARTS.findIndex((p) => p.id === part) + 1];
  const nextLesson = lessonByN(lesson.n + 1);

  const questions = () =>
    part === 'words' ? wordQuestions(lesson.words, seed) : part === 'grammar' ? grammarQuestions(lesson, seed) : part === 'talk' ? talkQuestions(lesson, seed) : reviewQuestions(lesson, seed);

  const finish = (r: QuizResult) => {
    setResult(r);
    setStage('done');
    savePart.mutate({ lesson: lesson.n, part, score: r.firstTry, total: r.total }, { onError: (e) => toast.error(toUserMessage(e)) });
    if (part === 'words' && cards.data)
      saveCards.mutate(
        wordCards(
          lesson.words.map((w) => w.id),
          r.misses,
          cards.data,
          mode,
        ),
        { onError: (e) => toast.error(toUserMessage(e)) },
      );
  };

  if (stage === 'quiz') return <KoQuiz questions={questions()} onFinish={finish} />;

  if (stage === 'done' && result)
    return (
      <Card className="space-y-4 p-6 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
        <p className="text-lg font-semibold">Xong phần {info.name.toLowerCase()}</p>
        <p className="text-sm text-muted-foreground">
          Đúng ngay lần đầu {result.firstTry}/{result.total}
          {part === 'words' && ' · các từ đã vào lịch ôn tập'}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => setStage('learn')}>
            Xem lại phần này
          </Button>
          {nextPart ? (
            <Button onClick={() => onNext(nextPart.id)}>
              Sang {nextPart.name.toLowerCase()} <ArrowRight />
            </Button>
          ) : nextLesson ? (
            <Button asChild>
              <Link to={`/ko/so-cap/buoi-${nextLesson.n}?phan=words`}>
                Buổi {nextLesson.n} <ArrowRight />
              </Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/ko/so-cap">Về lộ trình</Link>
            </Button>
          )}
        </div>
      </Card>
    );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{info.help}</p>
      {speech.error && <SpeechErrorNotice error={speech.error} language="ko" />}
      {part === 'words' && <WordList lesson={lesson} say={say} />}
      {part === 'grammar' && <GrammarNotes lesson={lesson} say={say} />}
      {part === 'talk' && <Dialogue lesson={lesson} say={say} />}
      {part === 'review' && <ReviewIntro lesson={lesson} />}
      <div className="flex justify-end">
        <Button size="lg" onClick={() => setStage('quiz')}>
          {doneBefore ? 'Luyện lại' : 'Bắt đầu luyện'} <ArrowRight />
        </Button>
      </div>
    </div>
  );
}

function WordList({ lesson, say }: { lesson: KoLesson; say: (t: string) => void }) {
  return (
    <Card className="p-0">
      <ul className="grid divide-y sm:grid-cols-2 sm:divide-y-0">
        {lesson.words.map((w) => (
          <li key={w.id} className="flex items-center gap-3 border-b px-4 py-2">
            <button type="button" onClick={() => say(w.ko)} className="text-muted-foreground hover:text-primary" aria-label={`Nghe ${w.ko}`}>
              <Volume2 className="size-4" />
            </button>
            <span className="text-lg font-medium" lang="ko">
              {w.ko}
            </span>
            <span className="ml-auto text-right text-sm text-muted-foreground">{w.vi}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function GrammarNotes({ lesson, say }: { lesson: KoLesson; say: (t: string) => void }) {
  return (
    <div className="space-y-3">
      {lesson.grammar.map((g) => (
        <Card key={g.pattern} className="space-y-3 p-5">
          <h2 className="text-xl font-semibold" lang="ko">
            {g.pattern}
          </h2>
          <p className="text-sm leading-relaxed">{g.explain}</p>
          <ul className="space-y-2">
            {g.examples.map((e) => (
              <li key={e.ko} className="flex items-start gap-2">
                <button type="button" onClick={() => say(e.ko)} className="mt-1 text-muted-foreground hover:text-primary" aria-label="Nghe câu">
                  <Volume2 className="size-4" />
                </button>
                <span>
                  <span className="block text-lg" lang="ko">
                    {e.ko}
                  </span>
                  <span className="block text-sm text-muted-foreground">{e.vi}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

function Dialogue({ lesson, say }: { lesson: KoLesson; say: (t: string, rate?: number) => void }) {
  const [vi, setVi] = useState(false);
  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => say(lesson.dialogue.map((d) => d.ko).join(' '), 0.8)}>
          <Play /> Nghe cả hội thoại
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setVi((v) => !v)}>
          {vi ? <EyeOff /> : <Eye />} {vi ? 'Ẩn' : 'Hiện'} nghĩa
        </Button>
      </div>
      <ul className="space-y-3">
        {lesson.dialogue.map((d, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="w-14 shrink-0 pt-1 text-sm font-medium text-muted-foreground" lang="ko">
              {d.who}
            </span>
            <button type="button" onClick={() => say(d.ko)} className="mt-1.5 text-muted-foreground hover:text-primary" aria-label="Nghe câu">
              <Volume2 className="size-4" />
            </button>
            <span>
              <span className="block text-lg" lang="ko">
                {d.ko}
              </span>
              {vi && <span className="block text-sm text-muted-foreground">{d.vi}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ReviewIntro({ lesson }: { lesson: KoLesson }) {
  const from = Math.max(1, lesson.n - 3);
  return (
    <Card className="space-y-2 p-5 text-sm leading-relaxed">
      <p>
        {lesson.n === 1
          ? 'Buổi đầu chưa có bài cũ, nên phần này ôn lại chính từ và câu của buổi 1.'
          : `Phần này trộn từ vựng của buổi ${from}${from < lesson.n - 1 ? `–${lesson.n - 1}` : ''} với ngữ pháp và câu của buổi ${lesson.n - 1}: khoảng 20 câu hỏi, đủ trong ${PART_MINUTES} phút.`}
      </p>
      <p className="text-muted-foreground">Sai câu nào, hãy đọc lại phần đáp án hiện ra rồi làm tiếp — không cần làm lại từ đầu.</p>
    </Card>
  );
}
