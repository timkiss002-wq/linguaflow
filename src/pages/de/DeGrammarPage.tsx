import { Languages, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useDeProgress } from '@/features/de/store';
import { PageBanner } from '@/features/hub/Hub';
import { COURSE } from '@/lib/de/course';
import { lessonOpen, partKey } from '@/lib/de/progress';
import { cn } from '@/lib/utils';
import { GrammarNote } from './DeLessonPage';

/** /de/ngu-phap — every grammar point of the course; open ones can be read again and practised, missed questions are counted. */
export default function DeGrammarPage() {
  const p = useDeProgress();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      <PageBanner icon={Languages} tone="violet" title="Ngữ pháp A1" description="Mỗi bài một điểm. Bấm để đọc lại, luyện lại; câu làm sai tự quay lại trong Ôn tập." aside={`${COURSE.filter((l) => p.parts[partKey(l.n, 'grammar')]).length}/${COURSE.length} điểm`} />
      <ul className="space-y-2">
        {COURSE.map((l) => {
          const ok = lessonOpen(p, l.n);
          const r = p.parts[partKey(l.n, 'grammar')];
          const wrong = Object.entries(p.fixes).filter(([k, f]) => f.open && k.startsWith(`${l.n}:`)).length;
          return (
            <li key={l.n} className="rounded-xl border bg-card">
              <button type="button" disabled={!ok} aria-expanded={open === l.n} onClick={() => setOpen((o) => (o === l.n ? null : l.n))} className={cn('flex w-full items-center gap-3 p-3 text-left', ok ? 'hover:bg-accent/50' : 'cursor-not-allowed text-muted-foreground')}>
                <span className="w-7 shrink-0 text-center text-sm tabular-nums text-muted-foreground">{l.n}</span>
                <span className="flex-1 font-medium" lang="de">
                  {l.pattern}
                </span>
                {wrong > 0 && <span className="rounded-full bg-warm-soft px-2 py-0.5 text-xs font-semibold text-warm-foreground">{wrong} câu còn sai</span>}
                <span className="text-sm text-muted-foreground">{!ok ? <Lock className="size-4" aria-label="Chưa mở" /> : r ? `${r.score}/${r.total}` : 'Chưa học'}</span>
              </button>
              {open === l.n && (
                <div className="space-y-3 border-t p-3">
                  <GrammarNote lesson={l} />
                  <Button asChild size="sm">
                    <Link to={`/de/bai/${l.n}?phan=grammar`}>{r ? 'Luyện lại' : 'Học điểm này'}</Link>
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
