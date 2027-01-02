import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { daysBehind, trackState, type PathStore, type TrackId } from '@/lib/path';
import { todayKey } from '@/lib/roadmap/plan';
import { TRACKS } from './PathPanel';

/** The heading of a track in the plan of the day, with the chapter being worked on. */
export function ChapterRow({ track, title, store }: { track: TrackId; title: string; store: PathStore }) {
  const t = TRACKS.find((x) => x.id === track)!;
  const c = trackState(t.chapters, store).current;
  const late = c ? daysBehind(c, todayKey()) : 0;
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b-2 border-foreground/80 pb-2" data-testid={`chapter-${track}`}>
      <h3 className="font-bold">{title}</h3>
      {c ? (
        <Link to={`/chang/${c.id}`} className="group flex min-w-0 flex-1 items-baseline justify-end gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <span className="min-w-0 truncate">
            Chương {c.n}/{t.chapters.length}: <span className="font-semibold text-foreground group-hover:underline">{c.title}</span>
            {late > 0 && <span className="font-semibold text-destructive">, chậm {late} ngày</span>}
          </span>
          <ArrowRight className="size-4 shrink-0 self-center" aria-label="Vào chương" />
        </Link>
      ) : (
        <p className="ml-auto text-sm text-muted-foreground">Đã qua hết các chương.</p>
      )}
    </div>
  );
}
