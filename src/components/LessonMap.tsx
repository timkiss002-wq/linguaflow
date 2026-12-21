import { Check, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { ProgressRing } from "@/components/ProgressRing";
import { cn } from "@/lib/utils";

export type MapState = "done" | "current" | "open" | "locked";

export interface MapNode {
  id: string | number;
  /** shown inside the circle while the lesson is not finished */
  n: number | string;
  title: string;
  /** a second line under the title, e.g. the Korean title or the letters of the lesson */
  sub?: string;
  subLang?: string;
  /** full text for the tooltip */
  hint?: string;
  to: string;
  state: MapState;
  /** parts finished / parts in total, drawn as a ring around the circle */
  progress?: { done: number; total: number };
}

const CIRCLE: Record<MapState, string> = {
  done: "bg-success text-success-foreground",
  current:
    "bg-primary text-primary-foreground shadow-lift ring-4 ring-primary/25",
  open: "bg-card text-foreground border-2 border-primary/40 hover:border-primary",
  locked: "bg-muted text-muted-foreground",
};

const STATE_VI: Record<MapState, string> = {
  done: "đã xong",
  current: "đang học",
  open: "chưa học",
  locked: "chưa mở",
};

/**
 * Lessons as a map of round nodes joined by a line (Duolingo, LingoDeer): done, the one being learnt, open and locked ones
 * can be told apart at a glance. Rows of `perRow` nodes; a locked node is not a link. Used by the Korean course, the Hangul
 * lessons and the chapters of the English path.
 */
export function LessonMap({
  nodes,
  perRow = 5,
  rowTitle,
  label,
}: {
  nodes: MapNode[];
  perRow?: number;
  rowTitle?: (first: MapNode, last: MapNode) => string;
  label: string;
}) {
  const rows: MapNode[][] = [];
  for (let i = 0; i < nodes.length; i += perRow)
    rows.push(nodes.slice(i, i + perRow));
  return (
    <div className="space-y-5" aria-label={label} data-testid="lesson-map">
      {rows.map((row, r) => {
        const rowDone = row.filter((n) => n.state === "done").length;
        return (
          <section
            key={r}
            className="rounded-2xl border bg-card p-4 shadow-soft"
            aria-label={rowTitle ? rowTitle(row[0]!, row.at(-1)!) : undefined}
          >
            {rowTitle && (
              <p className="mb-3 flex items-center justify-between text-sm font-semibold">
                <span>{rowTitle(row[0]!, row.at(-1)!)}</span>
                <span className="font-normal tabular-nums text-muted-foreground">
                  {rowDone}/{row.length}
                </span>
              </p>
            )}
            <ol
              className="grid gap-x-2"
              style={{
                gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))`,
              }}
            >
              {row.map((n, i) => {
                const inner = (
                  <>
                    <span className="relative flex size-16 items-center justify-center">
                      {n.progress &&
                        n.state !== "done" &&
                        n.state !== "locked" &&
                        n.progress.done > 0 && (
                          <ProgressRing
                            value={n.progress.done}
                            max={n.progress.total}
                            size={64}
                            stroke={4}
                            className="absolute inset-0"
                          />
                        )}
                      <span
                        className={cn(
                          "relative flex size-12 items-center justify-center rounded-full text-base font-bold transition-transform group-hover:scale-105 motion-reduce:transition-none",
                          CIRCLE[n.state],
                        )}
                      >
                        {n.state === "done" ? (
                          <Check
                            className="size-5"
                            strokeWidth={3}
                            aria-hidden
                          />
                        ) : n.state === "locked" ? (
                          <Lock className="size-4" aria-hidden />
                        ) : (
                          n.n
                        )}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "mt-1 line-clamp-2 text-center text-sm font-medium leading-tight",
                        n.state === "locked" && "text-muted-foreground",
                      )}
                    >
                      {n.title}
                    </span>
                    {n.sub && (
                      <span
                        className="line-clamp-1 text-center text-xs text-muted-foreground"
                        lang={n.subLang}
                      >
                        {n.sub}
                      </span>
                    )}
                    {n.state === "current" && (
                      <span className="mt-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                        Học tiếp
                      </span>
                    )}
                    <span className="sr-only">{STATE_VI[n.state]}</span>
                  </>
                );
                const cls =
                  "group relative flex flex-col items-center rounded-xl px-1 pb-2 pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
                return (
                  <li key={n.id} className="relative" data-state={n.state}>
                    {i < row.length - 1 && (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute left-1/2 top-9 z-0 h-1 w-full -translate-y-1/2 rounded-full",
                          n.state === "done" ? "bg-success/70" : "bg-muted",
                        )}
                      />
                    )}
                    {n.state === "locked" ? (
                      <span
                        className={cn(cls, "cursor-not-allowed")}
                        title={n.hint ?? STATE_VI[n.state]}
                      >
                        {inner}
                      </span>
                    ) : (
                      <Link
                        to={n.to}
                        className={cn(cls, "z-10")}
                        title={n.hint}
                      >
                        {inner}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
