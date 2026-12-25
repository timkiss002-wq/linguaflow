import { CheckCircle2, Circle, Play, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ProgressRing } from '@/components/ProgressRing';
import { StudyScene } from '@/components/StudyScene';
import { Button } from '@/components/ui/button';
import { useProfile } from '@/features/profile/api';
import { SITE_GLYPH, useSite, type Site } from '@/lib/ui/site';
import type { Tone } from '@/lib/ui/tones';
import { cn } from '@/lib/utils';
import { greeting } from './greeting';

/** The pieces the home and list pages of all three sites are built from, so EN, 中文 and 한국어 look like one app. */

export function HubHeader({ chip }: { chip?: ReactNode }) {
  const name = useProfile().data?.display_name;
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm text-muted-foreground first-letter:uppercase">{date}</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">{name ? `${greeting(new Date().getHours())}, ${name}` : 'Hôm nay'}</h1>
      </div>
      {chip && <p className="inline-flex items-center gap-1.5 rounded-full bg-warm-soft px-3 py-1 text-sm font-semibold text-warm-foreground">{chip}</p>}
    </header>
  );
}

/** The tone argument is kept so callers need no change; the banner takes the colours of the current site instead of its own rainbow. */
export type BannerTone = 'teal' | 'violet' | 'sky' | 'rose';

export function PageBanner({ icon: Icon, tone, title, description, aside }: { icon: LucideIcon; tone: BannerTone; title: string; description: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border-l-4 border-l-primary bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:px-5" data-tone={tone}>
      <div className="flex min-w-0 items-start gap-3">
        <Icon className="mt-0.5 size-6 shrink-0 text-primary" strokeWidth={1.8} aria-hidden />
        <div className="min-w-0 text-sm">
          <h1 className="text-lg font-bold">{title}</h1>
          <div className="text-muted-foreground">{description}</div>
        </div>
      </div>
      {aside && <p className="shrink-0 text-sm font-medium">{aside}</p>}
    </div>
  );
}

/** One thing to do today, drawn like a task of the English plan. */
export function TaskRow({ icon: Icon, tone, area, title, done, next, children, testId }: { icon: LucideIcon; tone: Tone; area: string; title: string; done: boolean; next?: boolean; children?: ReactNode; testId?: string }) {
  return (
    <div className={cn('rounded-xl border bg-card p-4', done && 'border-success/40 bg-success/5', next && 'border-primary/50 shadow-soft ring-1 ring-primary/30')} data-testid={testId}>
      <div className="flex items-start gap-3">
        <span data-tone={tone} className={cn('mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg', done ? 'bg-success/15 text-success' : 'bg-accent text-accent-foreground')}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">
            {next && <span className="mr-1.5 rounded bg-primary px-1.5 py-0.5 font-semibold text-primary-foreground">Làm tiếp</span>}
            {area}
          </p>
          <h3 className="font-semibold leading-snug">{title}</h3>
          {children}
        </div>
        <span className="mt-1 shrink-0" role="img" aria-label={done ? 'đã xong' : 'chưa xong'}>
          {done ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5 text-input" />}
        </span>
      </div>
    </div>
  );
}

/** A labelled progress bar of the side panel. */
export function Bar({ label, note, value, max, bar = 'bg-primary' }: { label: ReactNode; note: ReactNode; value: number; max: number; bar?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <p className="flex justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">{note}</span>
      </p>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={typeof label === 'string' ? `Tiến độ ${label}` : 'Tiến độ'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <div className={cn('h-full rounded-full', bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/**
 * The same "keep going" card on the home page of all three sites: a ring of today's tasks, the one thing to do next and a single big button.
 * With nothing left it turns into a quiet "done for today" card (the learner may still study ahead from the pages below).
 */
/** What the learner gets for a finished day: a tick in red pen, or 끝 — not a cup. */
function DoneStamp({ site }: { site: Site }) {
  return (
    <span aria-hidden className={cn('flex items-center justify-center text-4xl font-bold leading-none text-warm animate-in zoom-in-50 duration-500 motion-reduce:animate-none', site === 'ko' ? SITE_GLYPH.ko.font : SITE_GLYPH.en.font)}>
      {site === 'ko' ? '끝' : '✓'}
    </span>
  );
}

export function ContinueHero({
  done,
  total,
  next,
  finishedTitle = 'Hôm nay xong rồi',
  finishedDetail,
  art = false,
  testId = 'continue-hero',
}: {
  done: number;
  total: number;
  /** where the button goes; `go` instead when something has to happen first (`busy` meanwhile) */
  next?: { title: string; detail?: ReactNode } & ({ to: string } | { go: () => void; busy?: boolean });
  finishedTitle?: string;
  finishedDetail?: ReactNode;
  /** the desk drawing on the right (wide screens) */
  art?: boolean;
  testId?: string;
}) {
  const finished = !next;
  const site = useSite();
  return (
    <section
      className={cn('flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border p-5 text-foreground shadow-soft', finished ? 'border-success/40 bg-success/5' : 'hero bg-card')}
      aria-label="Việc tiếp theo"
      data-testid={testId}
    >
      <ProgressRing value={finished ? total : done} max={Math.max(1, total)} size={84} stroke={9}>
        {finished ? (
          <DoneStamp site={site} />
        ) : (
          <span className="text-lg font-bold tabular-nums" aria-label={`${done} trên ${total} việc hôm nay`}>
            {done}/{total}
          </span>
        )}
      </ProgressRing>
      <div className="min-w-0 flex-1 basis-44">
        <p className="text-sm font-medium text-muted-foreground">{finished ? 'Hôm nay' : 'Việc tiếp theo'}</p>
        <h2 className="text-xl font-bold leading-snug">{finished ? finishedTitle : next.title}</h2>
        {(finished ? finishedDetail : next.detail) && <p className="mt-0.5 text-sm text-muted-foreground">{finished ? finishedDetail : next.detail}</p>}
      </div>
      {next && 'to' in next && (
        <Button asChild size="lg" data-testid="next-task">
          <Link to={next.to}>
            <Play aria-hidden /> Học tiếp
          </Link>
        </Button>
      )}
      {next && 'go' in next && (
        <Button size="lg" onClick={next.go} disabled={next.busy} data-testid="next-task">
          <Play aria-hidden /> Học tiếp
        </Button>
      )}
      {art && <StudyScene className="hidden h-28 shrink-0 2xl:block" />}
    </section>
  );
}
