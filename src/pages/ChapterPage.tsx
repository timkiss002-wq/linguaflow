import { ArrowLeft, ArrowRight, BookOpen, Lock, Play } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { McqRunner } from '@/features/daily/McqRunner';
import { TRACKS } from '@/features/path/PathPanel';
import { TEST_PASS, chapterById, saveTest, testItems, trackState, type PathChapter } from '@/lib/path';
import { structureById } from '@/lib/grammar/structures';
import { useSpeech } from '@/features/audio/useSpeech';

/** /chang/:chapterId — one chapter of a track: what to study, then the test that opens the next chapter. */
export default function ChapterPage() {
  const { chapterId = '' } = useParams();
  const chapter = chapterById(chapterId);
  if (!chapter)
    return (
      <EmptyState
        icon={BookOpen}
        title="Không có chương này"
        action={
          <Button asChild variant="outline">
            <Link to="/lo-trinh">Xem lộ trình</Link>
          </Button>
        }
      />
    );
  return <Chapter key={chapter.id} chapter={chapter} />;
}

function Chapter({ chapter }: { chapter: PathChapter }) {
  const track = TRACKS.find((t) => t.id === chapter.track)!;
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState<ReturnType<typeof testItems> | null>(null);
  const [passed, setPassed] = useState(false);
  const state = trackState(track.chapters).chapters.find((c) => c.id === chapter.id)!.state;
  const next = track.chapters[chapter.n];
  const start = () => {
    setPassed(false);
    setAttempt((n) => n + 1);
    setItems(testItems(chapter));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/lo-trinh" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Lộ trình
      </Link>
      <header>
        <p className="text-sm font-medium text-muted-foreground">
          Chặng {track.title.toLowerCase()} · Chương {chapter.n}/{track.chapters.length}
        </p>
        <h1 className="text-2xl font-bold tracking-tight">{chapter.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bài kiểm tra {chapter.track === 'grammar' ? '12 câu' : '20 từ'}. Đúng từ {TEST_PASS * 100}% ngay lần đầu là mở chương sau. Chưa đạt thì ôn lại rồi làm đề khác.
        </p>
      </header>

      {state === 'locked' ? (
        <p className="flex items-center gap-1.5 rounded-lg bg-warm-soft px-3 py-2 text-sm font-medium text-warm-foreground">
          <Lock className="size-4" aria-hidden /> Qua bài kiểm tra chương {chapter.n - 1} trước.
        </p>
      ) : items ? (
        <McqRunner
          key={attempt}
          items={items}
          exam
          doneText="Qua chương."
          onFinish={(score, total) => setPassed(saveTest(chapter.id, score, total))}
          extra={
            passed ? (
              <Button asChild>
                <Link to={next ? `/chang/${next.id}` : '/lo-trinh'}>
                  {next ? `Sang chương ${next.n}` : 'Xong cả chặng'} <ArrowRight />
                </Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={start}>
                Làm đề khác
              </Button>
            )
          }
        />
      ) : (
        <>
          {chapter.topic ? (
            <section className="rounded-xl border bg-card p-4">
              <h2 className="font-semibold">1. Học bài</h2>
              <p className="mt-1 text-sm text-muted-foreground">Các điểm của chương được học dần trong bài ngữ pháp mỗi ngày. Muốn học ngay thì mở công thức và bài luyện.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {structureById(chapter.topic)!.points.map((p) => (
                  <li key={p.id}>
                    <b>{p.name}.</b> {p.rule}
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="mt-3">
                <Link to={`/grammar/${chapter.topic}`}>
                  <BookOpen aria-hidden /> Công thức và bài luyện
                </Link>
              </Button>
            </section>
          ) : (
            <WordList chapter={chapter} />
          )}
          <section className="rounded-xl border bg-card p-4">
            <h2 className="font-semibold">2. Kiểm tra</h2>
            <p className="mt-1 text-sm text-muted-foreground">{state === 'done' ? 'Bạn đã qua chương này, làm lại để ôn cũng được.' : 'Học xong hoặc đã biết rồi thì làm luôn.'}</p>
            <Button className="mt-3" onClick={start} data-testid="start-test">
              <Play aria-hidden /> Làm bài kiểm tra
            </Button>
          </section>
        </>
      )}
    </div>
  );
}

function WordList({ chapter }: { chapter: PathChapter }) {
  const { play, defaultRate } = useSpeech('en');
  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="font-semibold">1. Học {chapter.words!.length} từ</h2>
      <p className="mt-1 text-sm text-muted-foreground">Học 15 từ mỗi ngày như trong kế hoạch. Bấm vào từ để nghe.</p>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium text-primary">Xem danh sách từ của chương</summary>
        <ul className="mt-2 grid gap-x-4 sm:grid-cols-2">
          {chapter.words!.map((w) => (
            <li key={w.t} className="border-b py-1 text-sm">
              <button type="button" className="font-semibold hover:underline" lang="en" onClick={() => void play(w.t, w.t, defaultRate)}>
                {w.t}
              </button>{' '}
              <span className="text-muted-foreground">{w.m}</span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
