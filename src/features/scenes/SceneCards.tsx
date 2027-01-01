import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PlacePicture } from '@/features/talk/PlacePicture';
import type { Scene } from '@/lib/grammar-ways';
import { nextScene, type TalkStore } from '@/lib/talks/store';

/** The conversations by situation as pictures, the next one on a button. `locked`: why one is not open yet, or nothing. */
export function SceneCards<S extends Scene & { about: string }>({ scenes, talks, base, locked }: { scenes: S[]; talks: TalkStore; base: string; locked: (s: S) => ReactNode }) {
  const next = nextScene(
    talks,
    scenes.filter((s) => !locked(s)),
  );
  return (
    <div className="space-y-4">
      {next && (
        <Button asChild size="lg">
          <Link to={`${base}/${next.id}`}>
            {talks[next.id] ? 'Nói lại' : 'Nói tiếp'}: {next.title} <ArrowRight />
          </Link>
        </Button>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {scenes.map((s) => {
          const why = locked(s);
          const had = talks[s.id];
          const body = (
            <>
              <PlacePicture place={s.place} who={s.who} look={s.look!} speaker={null} className={why ? 'h-32 opacity-40 grayscale' : 'h-32'} />
              <div className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.title}</p>
                  <p className="text-sm text-muted-foreground">
                    <span lang={s.lang}>{s.who}</span> · {s.about}
                  </p>
                  {why && <p className="mt-1 text-sm text-muted-foreground">{why}</p>}
                  {had && had.slips.length > 0 && <p className="mt-1 text-sm text-warm-foreground">{had.slips.length} chỗ nên nói lại</p>}
                </div>
                {why ? <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="Chưa mở" /> : had && <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Đã nói" />}
              </div>
            </>
          );
          return (
            <li key={s.id}>
              {why ? (
                <div className="h-full overflow-hidden rounded-2xl border bg-card">{body}</div>
              ) : (
                <Link to={`${base}/${s.id}`} className="block h-full overflow-hidden rounded-2xl border bg-card shadow-soft hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
