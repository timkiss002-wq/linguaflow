import { CheckCircle2, MessagesSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageBanner } from '@/features/hub/Hub';
import { useKoParts } from '@/features/ko/api';
import { SceneCards } from '@/features/scenes/SceneCards';
import { useKoReached } from '@/features/ko/reached';
import { KO_SCENES } from '@/lib/talks/scenes';
import { TALKS } from '@/lib/talks/store';
import { COURSE } from '@/lib/ko/course';

/** /ko/hoi-thoai — the conversation of every session, to have again at any time. */
export default function KoTalksPage() {
  const parts = useKoParts();
  const done = new Set((parts.data ?? []).filter((p) => p.part === 'talk').map((p) => p.lesson));
  const talks = TALKS.ko.useValue();
  const reached = useKoReached() ?? 0;
  return (
    <div className="space-y-4">
      <PageBanner icon={MessagesSquare} tone="rose" title="Hội thoại tình huống" description="Nghe người kia nói, chọn cách trả lời, rồi nói theo thành tiếng. Không chấm điểm, không thu âm. Câu chỉ dùng từ đã học; học tới đâu mở tới đó." aside={`Đã nói ${KO_SCENES.filter((s) => talks[s.id]).length}/${KO_SCENES.length} tình huống`} />
      <SceneCards scenes={KO_SCENES} talks={talks} base="/ko/hoi-thoai" locked={(s) => s.after > reached && `Mở khi học xong từ vựng và ngữ pháp tới buổi ${s.after}`} />
      <h2 className="pt-4 text-lg font-bold">Hội thoại trong buổi học</h2>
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
