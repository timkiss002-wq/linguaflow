import { MessageCircle } from 'lucide-react';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useLearntWords } from '@/features/hsk/api';
import { learntIds } from '@/features/hsk/notebook';
import { PageBanner } from '@/features/hub/Hub';
import { SceneCards } from '@/features/scenes/SceneCards';
import { missingFor, ZH_SCENES } from '@/lib/hsk/talks';
import { TALKS } from '@/lib/talks/store';

/** /zh/hoi-thoai — conversations by situation; each opens when its words have been learnt. */
export default function ZhTalksPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const talks = TALKS.zh.useValue();
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!book.data || !words.data) return <Skeleton className="h-96" />;
  const learnt = learntIds(words.data);
  const { byId } = book.data;
  return (
    <div className="space-y-6">
      <PageBanner
        icon={MessageCircle}
        tone="rose"
        title="Hội thoại tình huống"
        description="Nghe người kia nói, chọn cách trả lời, rồi nói theo thành tiếng. Không chấm điểm, không thu âm. Câu chỉ dùng từ bạn đã biết và những từ đã học trong Sổ từ; học thêm từ thì mở thêm tình huống."
        aside={`Đã nói ${ZH_SCENES.filter((s) => talks[s.id]).length}/${ZH_SCENES.length} · đang mở ${ZH_SCENES.filter((s) => !missingFor(s, learnt).length).length}`}
      />
      <SceneCards
        scenes={ZH_SCENES}
        talks={talks}
        base="/zh/hoi-thoai"
        locked={(s) => {
          const missing = missingFor(s, learnt);
          return (
            missing.length > 0 && (
              <>
                Cần học thêm {missing.length} từ: <span lang="zh">{missing.slice(0, 4).map((id) => byId.get(id)?.hz).join('、')}</span>
                {missing.length > 4 && '…'}
              </>
            )
          );
        }}
      />
    </div>
  );
}
