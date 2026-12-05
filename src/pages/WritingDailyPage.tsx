import { ArrowLeft, CheckCircle2, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { EssayQuestion, LevelCard } from '@/features/writing-daily/parts';
import { practicePassed } from '@/lib/practice/results';
import { todayKey, type Task } from '@/lib/roadmap/plan';
import { award, awarded, essayById, essayFor, essayItems, levelOn, partName, partParas, scoreAward, writingRunKey, writingStreak, type Essay, type EssayPara } from '@/lib/writing-daily';

const INTRO = (
  <>
    Writing chỉ luyện bằng cách <b>dịch</b>: mỗi bài được chia 2 ngày, câu nào cũng theo đúng template của lớp. Gợi ý chữ cái đầu ít dần khi bạn lên cấp. Đúng ngay lần đầu ≥ 80% trong tuần thì tuần sau lên cấp.
  </>
);

function Text({ paras }: { paras: EssayPara[] }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed" lang="en">
      {paras.map((p) => (
        <p key={p.label}>
          <span className="mr-1 text-xs font-medium text-muted-foreground">[{p.label}]</span>
          {p.lines.map((l) => l.en[0]).join(' ')}
        </p>
      ))}
    </div>
  );
}

/**
 * /viet-bai/:date — the day's half of the path's essay (Task 1 / Task 2 alternating), at the week's level.
 * /luyen-viet/:essayId — a whole essay for extra practice, from the Writing page.
 */
export default function WritingDailyPage() {
  const { date, essayId } = useParams();
  if (essayId) return <FreeEssay id={essayId} />;
  return (
    <PracticeShell date={date ?? ''} kind="writing-daily" title="Writing · luyện dịch bài" intro={INTRO} empty="Writing có vào các ngày từ thứ Hai đến thứ Sáu.">
      {({ task, save }) => <DayPart key={date} date={date!} task={task} save={save} />}
    </PracticeShell>
  );
}

function DayPart({ date, task, save }: { date: string; task: Task; save: (score: number, total: number, answers?: unknown, passed?: boolean) => void }) {
  const level = levelOn(date, todayKey());
  const essay = useMemo(() => essayFor(task.essay!.k, level), [task, level]);
  const part = task.essay!.part;
  const paras = partParas(essay, part);
  const items = useMemo(() => essayItems(essay, paras, level.hint), [essay, paras, level.hint]);
  const [, bump] = useState(0);
  const done = practicePassed(task.id);
  const points = awarded(task.id);

  const finish = (score: number, total: number, answers: unknown, passed: boolean) => {
    save(score, total, answers, passed);
    if (awarded(task.id) === undefined) {
      const got = award(task.id, scoreAward(score, total, level, writingStreak(date)));
      if (got) toast.success(`+${got} điểm Writing`, { description: score === total ? 'Hoàn hảo: đúng hết ngay lần đầu!' : `${score}/${total} câu đúng ngay lần đầu` });
    }
    bump((n) => n + 1);
  };

  return (
    <div className="space-y-5">
      <LevelCard date={date} />
      <EssayQuestion essay={essay} />
      {part === 1 && (
        <details className="rounded-xl border bg-muted/30 p-4">
          <summary className="cursor-pointer text-sm font-medium">Nửa đầu của bài (đã dịch hôm trước)</summary>
          <div className="mt-2">
            <Text paras={partParas(essay, 0)} />
          </div>
        </details>
      )}
      <WriteRunner key={essay.id} items={items} mode="translate" heading={`Task ${essay.task} · ${partName(essay.task, part)}`} onFinish={finish} storageKey={writingRunKey(date)} />
      {done && (
        <section className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4" aria-labelledby="text">
          <h2 id="text" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="size-4 text-success" aria-hidden /> {part === 0 ? 'Nửa đầu bài viết' : 'Bài viết hoàn chỉnh'}
            {points !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warm-soft px-2 py-0.5 text-xs text-warm-foreground">
                <Star className="size-3" aria-hidden /> +{points} điểm
              </span>
            )}
          </h2>
          <Text paras={part === 0 ? paras : essay.paras} />
          {part === 0 && <p className="text-xs text-muted-foreground">Ngày Writing tiếp theo: dịch nửa sau của bài này.</p>}
        </section>
      )}
    </div>
  );
}

/** A whole essay for extra practice (points once per essay: the sentences right first time + 10). */
function FreeEssay({ id }: { id: string }) {
  const essay = essayById(id);
  const level = levelOn(todayKey(), todayKey());
  const items = useMemo(() => (essay ? essayItems(essay, essay.paras, level.hint) : []), [essay, level.hint]);
  const [finished, setFinished] = useState(false);
  if (!essay)
    return (
      <EmptyState
        icon={ArrowLeft}
        title="Không tìm thấy bài này"
        action={
          <Button asChild variant="outline">
            <Link to="/luyen-viet">Về Writing</Link>
          </Button>
        }
      />
    );
  const key = `free:${essay.id}`;
  const finish = (score: number) => {
    const got = award(key, { sentences: score * 5, done: 10, perfect: 0, streak: 0, total: score * 5 + 10 });
    if (got) toast.success(`+${got} điểm Writing (luyện thêm)`);
    setFinished(true);
  };
  return <FreeView essay={essay} items={items} finished={finished} onFinish={finish} runKey={`writing-free:${essay.id}`} />;
}

function FreeView({ essay, items, finished, onFinish, runKey }: { essay: Essay; items: ReturnType<typeof essayItems>; finished: boolean; onFinish: (score: number) => void; runKey: string }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/luyen-viet" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Writing
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Luyện thêm · cả bài</h1>
        <p className="mt-1 text-sm text-muted-foreground">Dịch trọn một bài, gợi ý theo cấp độ hiện tại của bạn.</p>
      </header>
      <EssayQuestion essay={essay} />
      <WriteRunner key={essay.id} items={items} mode="translate" heading={`Task ${essay.task} · cả bài`} onFinish={(s) => onFinish(s)} storageKey={runKey} />
      {finished && (
        <section className="rounded-xl border border-success/40 bg-success/5 p-4">
          <Text paras={essay.paras} />
        </section>
      )}
    </div>
  );
}
