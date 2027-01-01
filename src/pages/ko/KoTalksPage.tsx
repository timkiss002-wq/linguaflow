import { CheckCircle2, MessagesSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageBanner } from '@/features/hub/Hub';
import { useKoParts } from '@/features/ko/api';
import { COURSE } from '@/lib/ko/course';

/** /ko/hoi-thoai — the conversation of every session, to have again at any time. */
export default function KoTalksPage() {
  const parts = useKoParts();
  const done = new Set((parts.data ?? []).filter((p) => p.part === 'talk').map((p) => p.lesson));
  return (
    <div className="space-y-4">
      <PageBanner icon={MessagesSquare} tone="rose" title="Hội thoại tình huống" description="Mỗi buổi một cuộc nói chuyện: nghe, chọn câu trả lời hợp lý, rồi đọc to theo. Nói lại bao nhiêu lần cũng được." aside={`${done.size}/${COURSE.length}`} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COURSE.map((l) => (
          <li key={l.n}>
            <Link to={`/ko/so-cap/buoi-${l.n}?phan=talk`} className="flex h-full items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary/60 hover:bg-accent/40">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold" lang="ko">
                  {l.title}
                </span>
                <span className="block text-sm text-muted-foreground">
                  Buổi {l.n} · {l.vi}
                </span>
                <span className="mt-1 block truncate text-sm" lang="ko">
                  {l.dialogue[0]!.ko}
                </span>
              </span>
              {done.has(l.n) && <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Đã nói" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
