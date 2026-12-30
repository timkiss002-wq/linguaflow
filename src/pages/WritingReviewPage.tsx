import { Check, Clock, Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { useDone } from '@/features/exam1912/done';
import { COMMON_MISTAKES, EXAM_TASKS, EXAM_TYPES, TASK1_ESSAYS, TASK2_ESSAYS, WARM_UP, examPrompt, examType, type ExamTask, type ReviewEssay } from '@/lib/exam1912';
import { useSubmission, useSubmissions } from '@/features/writing/api';
import { templateParts } from '@/lib/writing/guided';
import { cn } from '@/lib/utils';

/** /on-writing — seven essays in the teacher's template, each in the same steps: translate, write, write against the clock. */
export default function WritingReviewPage() {
  const done = useDone();
  const finished = EXAM_TASKS.filter((t) => done.has(t.id)).length;

  return (
    <>
      <PageHeader
        title="Ôn Writing"
        description="7 bài theo đúng khung của thầy. Mỗi bài đi từ dịch từng câu, đến tự viết, rồi viết bấm giờ. Làm bài nào trước cũng được."
        actions={
          <p className="text-sm text-muted-foreground tabular-nums">
            Đã xong <b className="text-foreground">{finished}</b>/{EXAM_TASKS.length} bước
          </p>
        }
      />

      <div className="space-y-8">
        <Group title="Khởi động">
          <ul className="grid gap-3 md:grid-cols-2">
            {WARM_UP.map((t) => (
              <li key={t.id}>
                <Step task={t} done={done.has(t.id)} next={false} />
              </li>
            ))}
          </ul>
        </Group>
        <Group title="Task 2" note="ít nhất 250 từ, khoảng 40 phút">
          <Essays essays={TASK2_ESSAYS} done={done} />
        </Group>
        <Group title="Task 1" note="ít nhất 150 từ, khoảng 20 phút">
          <Essays essays={TASK1_ESSAYS} done={done} />
        </Group>

        <div className="space-y-3">
          <details className="rounded-xl border bg-card px-4 py-3">
            <summary className="cursor-pointer font-medium">Khung bài của thầy</summary>
            <div className="mt-3 max-w-3xl space-y-4">
              {EXAM_TYPES.map((type) => (
                <div key={type.id}>
                  <p className="text-sm font-semibold">{type.name_vi}</p>
                  <p className="mb-1 text-sm text-muted-foreground">{type.plan_vi}</p>
                  {[1, 2, 3, 4].map((p) => (
                    <p key={p} className="mb-1 text-sm leading-relaxed" lang="en">
                      {type.frame
                        .filter((s) => s.p === p)
                        .map((s) => (
                          <span key={s.id} className="mr-1">
                            {templateParts(s).map((x, i) => (x.fixed ? <strong key={i}>{x.text}</strong> : <span key={i}>{x.text}</span>))}
                          </span>
                        ))}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </details>
          <details className="rounded-xl border bg-card px-4 py-3">
            <summary className="cursor-pointer font-medium">6 lỗi hay gặp</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
              {COMMON_MISTAKES.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
          </details>
          <SavedEssays />
          <p className="max-w-3xl text-xs text-muted-foreground">
            Bốn đề Task 2 lấy từ{' '}
            <a href="https://zim.vn/de-thi-ielts-writing-2026" target="_blank" rel="noreferrer" className="underline">
              bộ đề 2026 do ZIM tổng hợp
            </a>{' '}
            (không phải đề IELTS công bố). Ba đề Task 1 là đề luyện của LinguaFlow, có sẵn hình. Bài tự viết được lưu ở “Bài đã viết” trên trang này.
          </p>
        </div>
      </div>
    </>
  );
}

/** Every essay saved so far, the ones from the old free-writing page included. */
function SavedEssays() {
  const list = (useSubmissions().data ?? []).filter((s) => s.language === 'en');
  if (!list.length) return null;
  return (
    <details className="rounded-xl border bg-card p-4">
      <summary className="cursor-pointer font-semibold">Bài đã viết ({list.length})</summary>
      <ul className="mt-2 divide-y">
        {list.map((s) => (
          <li key={s.id} className="py-3">
            <SavedEssay id={s.id} title={s.title} date={s.created_at} />
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The text itself is only loaded when it is opened. */
function SavedEssay({ id, title, date }: { id: string; title: string; date: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm">
        <b>{title}</b> <span className="text-muted-foreground">· {new Date(date).toLocaleDateString('vi-VN')}</span>
      </summary>
      {open && <EssayText id={id} />}
    </details>
  );
}

function EssayText({ id }: { id: string }) {
  const { data, isError } = useSubmission(id);
  if (isError) return <p className="mt-2 text-sm text-destructive">Không tải được bài này. Đóng rồi mở lại để thử lần nữa.</p>;
  return (
    <p className="mt-2 max-w-3xl whitespace-pre-line text-sm leading-relaxed" lang="en">
      {data ? data.body : 'Đang tải…'}
    </p>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 flex items-baseline gap-2 text-lg font-bold">
        {title}
        {note && <span className="font-sans text-sm font-normal text-muted-foreground">{note}</span>}
      </h2>
      {children}
    </section>
  );
}

function Essays({ essays, done }: { essays: ReviewEssay[]; done: Set<string> }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {essays.map((e) => {
        const p = examPrompt(e.prompt);
        const next = e.steps.find((s) => !done.has(s.id))?.id;
        return (
          <li key={e.prompt} className="flex flex-col rounded-2xl border bg-card p-5 shadow-soft" data-essay={e.prompt}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold leading-snug">{p.title}</h3>
              <Badge variant="accent" className="shrink-0">
                {examType(p.type).name_vi.replace(/ \(.*\)$/, '')}
              </Badge>
            </div>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">{p.prompt_vi}</p>
            <ol className="space-y-2">
              {e.steps.map((s) => (
                <li key={s.id}>
                  <Step task={s} done={done.has(s.id)} next={s.id === next} />
                </li>
              ))}
            </ol>
          </li>
        );
      })}
    </ul>
  );
}

/** One step: a tick when done, a filled play mark on the step to do next. */
function Step({ task, done, next }: { task: ExamTask; done: boolean; next: boolean }) {
  return (
    <Link
      to={`/on-writing/${task.id}`}
      className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:border-primary hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        role="img"
        aria-label={done ? 'Đã xong' : 'Chưa làm'}
        className={cn('flex size-7 shrink-0 items-center justify-center rounded-full', done ? 'bg-success/15 text-success' : next ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}
      >
        {done ? <Check className="size-4" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{task.title}</span>
        <span className="block text-xs text-muted-foreground">{task.detail}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
        <Clock className="size-3.5" aria-hidden /> {task.minutes} phút
      </span>
    </Link>
  );
}
