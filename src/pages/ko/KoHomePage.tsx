import {
  ArrowRight,
  BookA,
  GraduationCap,
  Layers,
  RotateCcw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorState } from "@/components/ErrorState";
import { LessonMap, type MapNode } from "@/components/LessonMap";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Bar, ContinueHero, HubHeader, TaskRow } from "@/features/hub/Hub";
import { useKoCards } from "@/features/ko/api";
import { FeatureTiles, type Tile } from "@/features/path/FeatureTiles";
import { localDay } from "@/lib/hsk/plan";
import { COURSE_WORDS, isCourseId } from "@/lib/ko/course";
import { ITEMS, LESSONS, lessonItems } from "@/lib/ko/hangul";

const TILES: Tile[] = [
  {
    to: "/ko/so-cap",
    label: "Sơ cấp 1",
    note: "30 bài",
    icon: GraduationCap,
    bg: "from-violet-500 to-violet-700",
  },
  {
    to: "/ko/bang-chu-cai",
    label: "Bảng chữ",
    note: "Hangul và cách đọc",
    icon: BookA,
    bg: "from-sky-500 to-sky-700",
  },
  {
    to: "/ko/so-cap/on",
    label: "Ôn từ sơ cấp",
    note: "Từ đã học trong bài",
    icon: Layers,
    bg: "from-amber-600 to-orange-700",
  },
];

/** Korean "Hôm nay": review what is due, then the next Hangul lesson (each lesson opens when the one before is learnt). */
export default function KoHomePage() {
  const cards = useKoCards();
  if (cards.error)
    return (
      <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />
    );
  if (!cards.data) return <Skeleton className="h-96" />;

  const hangul = cards.data.filter((c) => !isCourseId(c.word_id));
  const now = new Date();
  const byId = new Map(hangul.map((c) => [c.word_id, c]));
  const due = hangul.filter((c) => new Date(c.due_at) <= now);
  const start = new Date(`${localDay(now)}T00:00:00`).getTime();
  const reviewedToday = hangul.filter(
    (c) => c.last_reviewed_at && Date.parse(c.last_reviewed_at) >= start,
  ).length;
  const lessonDone = (n: number) => lessonItems(n).every((i) => byId.has(i.id));
  const nextLesson = LESSONS.find((l) => !lessonDone(l.n));
  const mastered = hangul.filter((c) => c.status === "mastered").length;

  const reviewDone = due.length === 0;
  const hangulNodes: MapNode[] = LESSONS.map((l) => {
    const items = lessonItems(l.n);
    const learnt = items.filter((i) => byId.has(i.id)).length;
    const done = learnt === items.length;
    return {
      id: l.n,
      n: l.n,
      title: l.title,
      sub: items.map((i) => i.text).join(" "),
      subLang: "ko",
      hint: `Bài ${l.n}: ${l.title} · ${learnt}/${items.length} chữ`,
      to: `/ko/hoc/bai-${l.n}`,
      state: done ? "done" : l.n === nextLesson?.n ? "current" : "locked",
      progress: { done: learnt, total: items.length },
    };
  });
  const words = cards.data.length - hangul.length;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <HubHeader
          chip={
            <>
              <GraduationCap className="size-4" aria-hidden /> {hangul.length}/
              {ITEMS.length} chữ Hangul
            </>
          }
        />
        <ContinueHero
          done={Number(reviewDone && hangul.length > 0)}
          total={2}
          next={
            !reviewDone
              ? { title: `Ôn ${due.length} chữ đến hạn`, to: "/ko/hoc/on" }
              : nextLesson
                ? {
                    title: `Bài ${nextLesson.n}: ${nextLesson.title}`,
                    detail: "Bài bảng chữ cái tiếp theo",
                    to: `/ko/hoc/bai-${nextLesson.n}`,
                  }
                : {
                    title: "Học tiếp sơ cấp 1",
                    detail: "Mỗi ngày 15–20 phút, chọn bài nào cũng được",
                    to: "/ko/so-cap",
                  }
          }
        />
        <FeatureTiles tiles={TILES} />

        <section
          className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5"
          aria-labelledby="ko-today"
        >
          <h2 id="ko-today" className="text-lg font-bold">
            Kế hoạch hôm nay
          </h2>

          <TaskRow
            testId="ko-review"
            icon={RotateCcw}
            tone="amber"
            area="Ôn tập · làm trước"
            title="Ôn chữ đến hạn"
            done={reviewDone && hangul.length > 0}
            next={!reviewDone}
          >
            <p className="mt-1 text-sm text-muted-foreground">
              {due.length
                ? `${due.length} chữ đến hạn ôn`
                : hangul.length
                  ? "Không còn chữ nào đến hạn."
                  : "Học bài 1 để bắt đầu."}
              {reviewedToday ? ` · đã ôn ${reviewedToday} hôm nay` : ""}
            </p>
            {!reviewDone && (
              <Button asChild size="sm" className="mt-3">
                <Link to="/ko/hoc/on">
                  Ôn {due.length} chữ <ArrowRight />
                </Link>
              </Button>
            )}
          </TaskRow>

          {nextLesson ? (
            <TaskRow
              testId="ko-next"
              icon={BookA}
              tone="teal"
              area="Bảng chữ cái · bài mới"
              title={`Bài ${nextLesson.n}: ${nextLesson.title}`}
              done={false}
              next={reviewDone}
            >
              <p className="mt-1 text-sm text-muted-foreground">
                {nextLesson.intro}
              </p>
              <p
                className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-2xl tracking-wide"
                lang="ko"
              >
                {lessonItems(nextLesson.n)
                  .map((i) => i.text)
                  .join(" ")}
              </p>
              <Button
                asChild
                size="sm"
                className="mt-3"
                variant={reviewDone ? "default" : "outline"}
              >
                <Link to={`/ko/hoc/bai-${nextLesson.n}`}>
                  Học bài {nextLesson.n} <ArrowRight />
                </Link>
              </Button>
            </TaskRow>
          ) : (
            <TaskRow
              testId="ko-next"
              icon={GraduationCap}
              tone="violet"
              area="Sơ cấp 1"
              title="Đã học xong 8 bài Hangul"
              done={false}
              next={reviewDone}
            >
              <p className="mt-1 text-sm text-muted-foreground">
                Học tiếp sơ cấp 1 mỗi ngày 15–20 phút.
              </p>
              <Button
                asChild
                size="sm"
                className="mt-3"
                variant={reviewDone ? "default" : "outline"}
              >
                <Link to="/ko/so-cap">
                  Mở sơ cấp 1 <ArrowRight />
                </Link>
              </Button>
            </TaskRow>
          )}
        </section>

        <section aria-labelledby="ko-lessons" className="space-y-3">
          <h2 id="ko-lessons" className="font-bold">
            Các bài bảng chữ cái
          </h2>
          <LessonMap
            label="Các bài bảng chữ cái"
            nodes={hangulNodes}
            perRow={4}
          />
        </section>
      </div>

      <aside className="space-y-5">
        <section
          className="rounded-2xl border bg-card p-5 shadow-soft"
          aria-label="Tiến độ"
        >
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums">
              {Math.floor((hangul.length / ITEMS.length) * 100)}%
            </span>
            <span className="text-sm text-muted-foreground">
              bảng chữ Hangul
            </span>
          </p>
          <div className="mt-4 space-y-3">
            <Bar
              label="Chữ Hangul"
              note={`${hangul.length}/${ITEMS.length}`}
              value={hangul.length}
              max={ITEMS.length}
            />
            <Bar
              label="Đã thuộc chắc"
              note={`${mastered}/${ITEMS.length}`}
              value={mastered}
              max={ITEMS.length}
              bar="bg-warm"
            />
            <Bar
              label="Từ vựng sơ cấp 1"
              note={`${words}/${COURSE_WORDS.length}`}
              value={words}
              max={COURSE_WORDS.length}
              bar="bg-violet-500"
            />
          </div>
        </section>
        <p className="rounded-2xl border bg-muted/40 p-4 text-xs text-muted-foreground">
          Gõ chữ Hàn: cài bàn phím Korean (Windows: Cài đặt → Ngôn ngữ → thêm
          한국어, chuyển bằng Win + Space, phím Right Alt đổi Hàn/Anh) hoặc dùng
          bàn phím trên màn hình trong bài.
        </p>
      </aside>
    </div>
  );
}
