import { BookA, CheckCircle2, Languages, Lock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { LessonMap } from "@/components/LessonMap";
import { Button } from "@/components/ui/button";
import {
  GRAMMAR_CHAPTERS,
  VOCAB_CHAPTERS,
  daysToExam,
  trackState,
  type PathChapter,
  type TrackId,
} from "@/lib/path";
import { formatDay, todayKey, TARGET_BAND } from "@/lib/roadmap/plan";
import { cn } from "@/lib/utils";
import { usePath } from "./usePath";

export const TRACKS: {
  id: TrackId;
  title: string;
  icon: typeof BookA;
  chapters: PathChapter[];
  bar: string;
}[] = [
  {
    id: "grammar",
    title: "Ngữ pháp",
    icon: Languages,
    chapters: GRAMMAR_CHAPTERS,
    bar: "bg-primary",
  },
  {
    id: "vocab",
    title: "Từ vựng",
    icon: BookA,
    chapters: VOCAB_CHAPTERS,
    bar: "bg-warm",
  },
];

/** The distance to the target band: overall, per track, and the chapters of the chosen track. */
export function PathPanel({ wide = false }: { wide?: boolean }) {
  const store = usePath();
  const states = TRACKS.map((t) => ({
    ...t,
    ...trackState(t.chapters, store),
  }));
  // each track is half of the way
  const overall = Math.floor(
    states.reduce((n, t) => n + t.pct, 0) / states.length,
  );
  const [tab, setTab] = useState<TrackId>("grammar");
  const active = states.find((t) => t.id === tab)!;

  return (
    <section
      className="rounded-2xl border bg-card p-5 shadow-soft"
      aria-label="Lộ trình"
      data-testid="path-panel"
    >
      <p className="flex items-baseline gap-2">
        <span
          className="text-4xl font-bold tabular-nums"
          data-testid="path-overall"
        >
          {overall}%
        </span>
        <span className="text-sm text-muted-foreground">
          chặng đường tới IELTS Band {TARGET_BAND.toFixed(1)}
        </span>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Còn {daysToExam(todayKey())} ngày đến 15/04/2027
      </p>

      <div className="mt-4 space-y-3">
        {states.map((t) => (
          <div key={t.id} data-track={t.id}>
            <p className="flex justify-between text-sm">
              <span className="flex items-center gap-1.5 font-medium">
                <t.icon className="size-4" aria-hidden /> {t.title}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {t.done}/{t.total} chương
              </span>
            </p>
            <div
              className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={`Chặng ${t.title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={t.pct}
            >
              <div
                className={cn("h-full rounded-full", t.bar)}
                style={{ width: `${t.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div
        className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
        role="group"
        aria-label="Chọn chặng"
      >
        {states.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-md py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === t.id ? "bg-card shadow-sm" : "text-muted-foreground",
            )}
          >
            Chặng {t.title.toLowerCase()}
          </button>
        ))}
      </div>

      {wide ? (
        <div className="mt-3">
          <LessonMap
            label={`Các chương ${active.title.toLowerCase()}`}
            perRow={6}
            rowTitle={(a, b) => `Chương ${a.n}–${b.n}`}
            nodes={active.chapters.map((c) => ({
              id: c.id,
              n: c.n,
              title: c.title,
              sub: `nên xong ${formatDay(c.due).replace(/^\S+ /, "")}`,
              hint: `Chương ${c.n}: ${c.title}`,
              to: `/chang/${c.id}`,
              state:
                c.state === "done"
                  ? "done"
                  : c.state === "current"
                    ? "current"
                    : c.state === "locked"
                      ? "locked"
                      : "open",
            }))}
          />
        </div>
      ) : (
        <ol className="mt-3 max-h-[28rem] space-y-2 overflow-y-auto pr-1">
          {active.chapters.map((c) => (
            <li
              key={c.id}
              className={cn(
                "rounded-xl border px-3 py-2.5",
                c.state === "current" && "border-primary bg-accent/60",
                c.state === "locked" && "opacity-60",
              )}
              data-chapter-state={c.state}
            >
              <p className="flex justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Chương {c.n} · nên xong{" "}
                  {formatDay(c.due).replace(/^\S+ /, "")}
                </span>
                {c.state === "done" && (
                  <CheckCircle2
                    className="size-4 text-success"
                    aria-label="Đã qua"
                  />
                )}
                {c.state === "locked" && (
                  <Lock className="size-3.5" aria-label="Chưa mở" />
                )}
              </p>
              <p className="text-sm font-semibold">{c.title}</p>
              {c.state !== "locked" && (
                <Button
                  asChild
                  size="sm"
                  variant={c.state === "current" ? "default" : "ghost"}
                  className="mt-1.5"
                >
                  <Link to={`/chang/${c.id}`}>
                    {c.state === "current" ? "Học và kiểm tra" : "Xem lại"}
                  </Link>
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
