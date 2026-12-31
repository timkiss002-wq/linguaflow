import { ArrowRight, AudioLines, BookOpen, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LessonMap, type MapNode } from '@/components/LessonMap';
import { Button } from '@/components/ui/button';
import { useDeProgress } from '@/features/de/store';
import { Bar, ContinueHero, HubHeader, TaskRow } from '@/features/hub/Hub';
import { FeatureTiles, type Tile } from '@/features/path/FeatureTiles';
import { COURSE, PART_MINUTES, PARTS, REVIEW_MAX, WORDS } from '@/lib/de/course';
import { dueCards, learntCards, lessonDone, lessonOpen, nextLesson, nextPart, nextSound, openFixes, partsDone } from '@/lib/de/progress';
import { SOUND_LESSONS } from '@/lib/de/sounds';
import { localDay } from '@/lib/hsk/plan';

const TILES: Tile[] = [
  { to: '/de/phat-am', label: 'Phát âm', note: 'ä ö ü ß và cách đọc', glyph: 'ü' },
  { to: '/de/tu-vung', label: 'Từ vựng', note: 'der · die · das', glyph: 'Aa' },
  { to: '/de/on-tap', label: 'Ôn tập', note: 'Từ đến hạn, câu từng sai', glyph: '✓', warm: true },
  { to: '/de/ngu-phap', label: 'Ngữ pháp', note: '30 điểm A1', glyph: 'ist' },
  { to: '/de/hoi-thoai', label: 'Hội thoại', note: '30 tình huống', glyph: '„…“' },
];

/** German "Hôm nay", about 15 minutes: review what is due, then the next lesson (the four sound lessons come first). */
export default function DeHomePage() {
  const p = useDeProgress();
  const today = localDay();
  const due = dueCards(p).length;
  const fixes = openFixes(p, today).length;
  const reviewLeft = due + fixes > 0;
  const sound = nextSound(p);
  const lesson = nextLesson(p);
  const part = lesson && nextPart(p, lesson.n);
  const learntToday = Object.values(p.parts).some((r) => localDay(new Date(r.at)) === today);
  const words = learntCards(p);
  const finished = COURSE.filter((l) => lessonDone(p, l.n)).length;
  const reviewText = [due && `${Math.min(due, REVIEW_MAX)} từ`, fixes && `${Math.min(fixes, 5)} câu ngữ pháp từng sai`].filter(Boolean).join(' và ');
  const learn = sound
    ? { title: `Phát âm ${sound.n}: ${sound.title}`, detail: 'Khoảng 10 phút, học trước khi vào bài 1', to: `/de/phat-am/${sound.n}` }
    : lesson
      ? { title: `Bài ${lesson.n}: ${lesson.vi}`, detail: `${part ? `Phần tiếp theo: ${part.name.toLowerCase()} · ` : ''}cả bài khoảng ${PARTS.length * PART_MINUTES} phút`, to: `/de/bai/${lesson.n}` }
      : undefined;
  const nodes: MapNode[] = COURSE.map((l) => {
    const done = partsDone(p, l.n);
    return {
      id: l.n,
      n: l.n,
      title: l.vi,
      sub: l.title,
      subLang: 'de',
      hint: `Bài ${l.n}: ${l.vi} · ${l.pattern} · ${done}/${PARTS.length} phần`,
      to: `/de/bai/${l.n}`,
      state: done === PARTS.length ? 'done' : !lessonOpen(p, l.n) ? 'locked' : l.n === lesson?.n && !sound ? 'current' : 'open',
      progress: { done, total: PARTS.length },
    };
  });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <HubHeader chip={<><BookOpen className="size-4" aria-hidden /> {finished}/{COURSE.length} bài tiếng Đức</>} />
        <ContinueHero done={Number(!reviewLeft && words.length > 0) + Number(learntToday)} total={2} next={reviewLeft ? { title: `Ôn ${reviewText}`, detail: 'Ôn trước, rồi học bài mới', to: '/de/on-tap' } : learn} finishedTitle="Bạn đã học hết 30 bài A1" />
        <FeatureTiles tiles={TILES} />
        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5" aria-labelledby="de-today">
          <h2 id="de-today" className="text-lg font-bold">
            Kế hoạch hôm nay · khoảng 15 phút
          </h2>
          <TaskRow testId="de-review" icon={RotateCcw} tone="amber" area="Ôn tập · làm trước" title="Ôn từ đến hạn" done={!reviewLeft && words.length > 0} next={reviewLeft}>
            <p className="mt-1 text-sm text-muted-foreground">{reviewLeft ? reviewText : words.length ? 'Hôm nay không còn gì đến hạn.' : 'Học xong bài 1 sẽ có từ để ôn.'}</p>
            {reviewLeft && (
              <Button asChild size="sm" className="mt-3">
                <Link to="/de/on-tap">
                  Ôn ngay <ArrowRight />
                </Link>
              </Button>
            )}
          </TaskRow>
          {learn && (
            <TaskRow testId="de-next" icon={sound ? AudioLines : BookOpen} tone="teal" area={sound ? 'Phát âm · bài mới' : 'Bài mới'} title={learn.title} done={false} next={!reviewLeft}>
              <p className="mt-1 text-sm text-muted-foreground">{learn.detail}</p>
              <Button asChild size="sm" className="mt-3" variant={reviewLeft ? 'outline' : 'default'}>
                <Link to={learn.to}>
                  Học <ArrowRight />
                </Link>
              </Button>
            </TaskRow>
          )}
        </section>
        <section aria-labelledby="de-lessons" className="space-y-3">
          <h2 id="de-lessons" className="font-bold">
            30 bài A1
          </h2>
          <LessonMap label="Các bài tiếng Đức" nodes={nodes} perRow={5} rowTitle={(a, b) => `Bài ${a.n}–${b.n}`} />
        </section>
      </div>
      <aside className="space-y-5">
        <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-label="Tiến độ">
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums">{Math.floor((finished / COURSE.length) * 100)}%</span>
            <span className="text-sm text-muted-foreground">phần cơ bản A1</span>
          </p>
          <div className="mt-4 space-y-3">
            <Bar label="Bài học" note={`${finished}/${COURSE.length}`} value={finished} max={COURSE.length} />
            <Bar label="Từ đã học" note={`${words.length}/${WORDS.length}`} value={words.length} max={WORDS.length} bar="bg-warm" />
            <Bar label="Phát âm" note={`${SOUND_LESSONS.filter((l) => p.parts[`s${l.n}`]).length}/${SOUND_LESSONS.length}`} value={SOUND_LESSONS.filter((l) => p.parts[`s${l.n}`]).length} max={SOUND_LESSONS.length} bar="bg-violet-500" />
          </div>
        </section>
        <p className="rounded-2xl border bg-muted/40 p-4 text-xs text-muted-foreground">
          Không cần cài bàn phím Đức: bấm ä ö ü ß dưới ô gõ, hoặc gõ ae, oe, ue, ss.
        </p>
      </aside>
    </div>
  );
}
