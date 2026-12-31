import { CheckCircle2, Lock, MessagesSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDeProgress } from '@/features/de/store';
import { PageBanner } from '@/features/hub/Hub';
import { COURSE } from '@/lib/de/course';
import { lessonOpen, partKey } from '@/lib/de/progress';

/** /de/hoi-thoai — the conversations of the lessons, to have again at any time. */
export default function DeTalksPage() {
  const p = useDeProgress();
  return (
    <div className="space-y-4">
      <PageBanner icon={MessagesSquare} tone="rose" title="Hội thoại tình huống" description="Mỗi bài một cuộc nói chuyện, chỉ dùng từ đã học. Mở theo bài học, nói lại bao nhiêu lần cũng được." />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COURSE.map((l) => {
          const inner = (
            <>
              <span className="text-4xl" aria-hidden>
                {l.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold" lang="de">
                  {l.title}
                </span>
                <span className="block text-sm text-muted-foreground">
                  Bài {l.n} · {l.vi}
                </span>
              </span>
            </>
          );
          const cls = 'flex h-full items-center gap-3 rounded-xl border bg-card p-4';
          return (
            <li key={l.n}>
              {lessonOpen(p, l.n) ? (
                <Link to={`/de/bai/${l.n}?phan=talk`} className={`${cls} hover:border-primary/60 hover:bg-accent/40`}>
                  {inner}
                  {p.parts[partKey(l.n, 'talk')] && <CheckCircle2 className="size-5 text-success" aria-label="Đã nói" />}
                </Link>
              ) : (
                <div className={`${cls} opacity-60`}>
                  {inner}
                  <Lock className="size-4 text-muted-foreground" aria-label="Chưa mở" />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
