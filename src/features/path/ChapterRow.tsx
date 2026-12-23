import { ArrowRight, Flag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { daysBehind, trackState, type PathStore } from '@/lib/path';
import { todayKey } from '@/lib/roadmap/plan';
import { TRACKS } from './PathPanel';
import type { TrackId } from '@/lib/path';

/** The chapter being worked on, at the top of its track in the plan of the day. */
export function ChapterRow({ track, store }: { track: TrackId; store: PathStore }) {
  const t = TRACKS.find((x) => x.id === track)!;
  const c = trackState(t.chapters, store).current;
  if (!c) return <p className="rounded-xl border bg-card px-4 py-3 text-sm font-medium">Đã qua hết các chương của chặng này.</p>;
  const late = daysBehind(c, todayKey());
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-accent/50 px-4 py-3" data-testid={`chapter-${track}`}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Flag className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">
          Chương {c.n}/{t.chapters.length} · học bài rồi kiểm tra để lên chương
          {late > 0 && <span className="ml-1 font-semibold text-destructive">· chậm {late} ngày</span>}
        </p>
        <p className="truncate font-semibold">{c.title}</p>
      </div>
      <Button asChild size="sm" variant="outline" className="h-9">
        <Link to={`/chang/${c.id}`}>
          Vào chương <ArrowRight aria-hidden />
        </Link>
      </Button>
    </div>
  );
}
