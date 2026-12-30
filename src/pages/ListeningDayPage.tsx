import { ArrowLeft, CheckCircle2, Repeat } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { ListenRun, WholeTalk } from '@/features/listening/ListenRun';
import { isAnswered, openDay, readStore, record, segmentsOf, sessionById, type Segment } from '@/lib/listening';
import { todayKey } from '@/lib/roadmap/plan';
import { refreshRoadmap } from '@/lib/roadmap/progress';

/** /luyen-nghe/:date — the listening of today; /luyen-nghe/bai/:sessionId — any half lesson, chosen by hand. */
export default function ListeningDayPage() {
  const { date, sessionId } = useParams();
  const today = todayKey();
  const session = sessionById(sessionId);
  if (session) return <Lesson key={session.id} segments={session.segments} left={session.segments} date={today} />;
  if (date !== today) return <Navigate to={sessionId ? '/luyen-nghe' : `/luyen-nghe/${today}`} replace />;
  return <Day key={date} date={date} />;
}

function Day({ date }: { date: string }) {
  const segments = useMemo(() => segmentsOf(openDay(date)), [date]);
  // the parts left when the page was opened: leaving half way loses nothing
  const left = useMemo(() => {
    const s = readStore();
    return segments.filter((g) => !isAnswered(s, g.id, date));
  }, [segments, date]);
  return <Lesson segments={segments} left={left} date={date} />;
}

function Lesson({ segments, left, date }: { segments: Segment[]; left: Segment[]; date: string }) {
  const [over, setOver] = useState(left.length === 0);
  const main = segments.at(-1);
  const again = main ? left.filter((g) => g.lesson !== main.lesson).length : 0;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to="/luyen-nghe" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Listening
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Luyện nghe</h1>
      {!main ? (
        <EmptyState
          icon={CheckCircle2}
          title="Không còn đoạn nào sai"
          description="Cuối tuần chỉ nghe lại đoạn sai, nên hôm nay không có bài. Muốn nghe thêm thì chọn một bài bất kỳ."
          action={
            <Button asChild variant="outline">
              <Link to="/luyen-nghe">Chọn bài nghe</Link>
            </Button>
          }
        />
      ) : over ? (
        <Result segments={segments} />
      ) : (
        <ListenRun
          segments={left}
          title={main.lesson.title}
          lead={again ? `${again} đoạn hôm trước sai được nghe lại trước. ${main.lesson.intro}` : main.lesson.intro}
          onFirst={(id, right) => record(id, right, date)}
          onDone={() => {
            setOver(true);
            refreshRoadmap();
          }}
        />
      )}
    </div>
  );
}

function Result({ segments }: { segments: Segment[] }) {
  const { tries } = readStore();
  const wrong = segments.filter((g) => !tries[g.id]?.right);
  return (
    <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft" data-testid="listening-result">
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2 className="size-5 text-success" aria-hidden /> Nghe ra ngay lần đầu {segments.length - wrong.length}/{segments.length} đoạn
        </p>
        {wrong.length > 0 && (
          <p className="flex items-start gap-2 text-sm">
            <Repeat className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {wrong.length} đoạn chưa nghe ra sẽ quay lại trong những bài sau.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to="/dashboard">Về Hôm nay</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/luyen-nghe">Chọn bài khác</Link>
        </Button>
      </div>
      <div className="space-y-2 border-t pt-5">
        <h2 className="font-semibold">Nghe lại một lượt</h2>
        <p className="text-sm text-muted-foreground">Giờ đã biết nội dung, bạn nghe liền mạch như lúc thi. Bấm vào câu nào thì nghe từ câu đó.</p>
        <WholeTalk segments={segments} />
      </div>
    </section>
  );
}
