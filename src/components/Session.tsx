import { RotateCcw, X } from "lucide-react";
import type { ReactNode } from "react";
import { ProgressRing } from "@/components/ProgressRing";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The top of a practice screen, shared by the Chinese and Korean sessions: a way out on the left, a thick bar that fills
 * as answers are given, and where the learner is (group, word) on the right. Nothing else competes with the question.
 */
export function SessionBar({
  value,
  label,
  count,
  onExit,
  exitLabel,
}: {
  value: number;
  label: string;
  count?: ReactNode;
  onExit: () => void;
  exitLabel: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="flex items-center gap-3" data-testid="session-bar">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 text-muted-foreground"
        onClick={onExit}
        aria-label={exitLabel}
        title={exitLabel}
      >
        <X />
      </Button>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label={label}
        className="h-3 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none",
            pct >= 100 ? "bg-success" : "bg-primary",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {count && (
        <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
          {count}
        </span>
      )}
    </div>
  );
}

/** The end of a session: a ring with how much was remembered, the words of the round below it, and one button. */
export function SessionDone({
  title,
  remembered,
  total,
  rememberedNote,
  children,
  onDone,
}: {
  title: string;
  remembered: number;
  total: number;
  rememberedNote: string;
  children?: ReactNode;
  onDone: () => void;
}) {
  return (
    <div
      className="mx-auto max-w-xl space-y-5 text-center"
      data-testid="session-done"
    >
      <div className="flex flex-col items-center gap-3">
        <ProgressRing
          value={remembered}
          max={Math.max(1, total)}
          size={96}
          stroke={10}
        >
          <span
            aria-hidden
            className="text-4xl font-bold leading-none text-warm animate-in zoom-in-50 duration-500 motion-reduce:animate-none"
          >
            ✓
          </span>
        </ProgressRing>
        <div>
          <h2 className="text-2xl font-semibold">{title}</h2>
          <p className="text-muted-foreground">
            <b className="text-foreground tabular-nums">
              {remembered}/{total}
            </b>{" "}
            {rememberedNote}
          </p>
        </div>
      </div>
      {children}
      <Button onClick={onDone} autoFocus size="lg">
        <RotateCcw /> Xong
      </Button>
    </div>
  );
}
