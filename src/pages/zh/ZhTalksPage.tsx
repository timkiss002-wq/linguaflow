import { ArrowRight, CheckCircle2, Lock, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useLearntWords } from '@/features/hsk/api';
import { learntIds } from '@/features/hsk/notebook';
import { PageBanner } from '@/features/hub/Hub';
import { PlacePicture } from '@/features/talk/PlacePicture';
import { missingFor, nextTalk, useTalks, ZH_SCENES } from '@/lib/hsk/talks';

/** /zh/hoi-thoai — conversations by situation; each opens when its words have been learnt. */
export default function ZhTalksPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const talks = useTalks();
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!book.data || !words.data) return <Skeleton className="h-96" />;
  const learnt = learntIds(words.data);
  const open = ZH_SCENES.filter((s) => !missingFor(s, learnt).length).length;
  const next = nextTalk(talks, learnt);
  return (
    <div className="space-y-6">
      <PageBanner
        icon={MessageCircle}
        tone="rose"
        title="Hội thoại tình huống"
        description="Nghe người kia nói, chọn cách trả lời, rồi nói theo thành tiếng. Không chấm điểm, không thu âm. Câu chỉ dùng từ bạn đã biết và những từ đã học trong Sổ từ; học thêm từ thì mở thêm tình huống."
        aside={`Đã nói ${ZH_SCENES.filter((s) => talks[s.id]).length}/${ZH_SCENES.length} · đang mở ${open}`}
      />
      {next && (
        <Button asChild size="lg">
          <Link to={`/zh/hoi-thoai/${next.id}`}>
            {talks[next.id] ? 'Nói lại' : 'Nói tiếp'}: {next.title} <ArrowRight />
          </Link>
        </Button>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ZH_SCENES.map((s) => {
          const missing = missingFor(s, learnt);
          const had = talks[s.id];
          const body = (
            <>
              <PlacePicture place={s.place} who={s.who} look={s.look!} speaker={null} className={missing.length ? 'h-32 opacity-40 grayscale' : 'h-32'} />
              <div className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.title}</p>
                  <p className="text-sm text-muted-foreground">
                    <span lang="zh">{s.who}</span> · {s.about}
                  </p>
                  {missing.length > 0 && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Cần học thêm {missing.length} từ: <span lang="zh">{missing.slice(0, 4).map((id) => book.data.byId.get(id)?.hz).join('、')}</span>
                      {missing.length > 4 && '…'}
                    </p>
                  )}
                  {had && had.slips.length > 0 && <p className="mt-1 text-sm text-warm-foreground">{had.slips.length} chỗ nên nói lại</p>}
                </div>
                {missing.length ? <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="Chưa mở" /> : had && <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Đã nói" />}
              </div>
            </>
          );
          return (
            <li key={s.id}>
              {missing.length ? (
                <div className="h-full overflow-hidden rounded-2xl border bg-card">{body}</div>
              ) : (
                <Link to={`/zh/hoi-thoai/${s.id}`} className="block h-full overflow-hidden rounded-2xl border bg-card shadow-soft hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
