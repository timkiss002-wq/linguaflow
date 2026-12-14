import { CheckCircle2, Circle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useDone } from '@/features/exam1912/done';
import { dayKey } from '@/lib/daily';
import { COMMON_MISTAKES, EXAM_DAYS, EXAM_TASKS, EXAM_TYPES, daysLeft } from '@/lib/exam1912';
import { templateParts } from '@/lib/writing/guided';
import { cn } from '@/lib/utils';

export default function Exam1912Page() {
  const done = useDone();
  const today = dayKey();
  const left = daysLeft(today);
  const required = EXAM_TASKS.filter((t) => !t.optional);
  const finished = required.filter((t) => done.has(t.id)).length;

  return (
    <>
      <PageHeader
        title="Thi Writing 19/12"
        description={`${left > 0 ? `Còn ${left} ngày. ` : left === 0 ? 'Hôm nay thi. ' : ''}Chỉ luyện Writing, theo đúng khung của thầy. Không học từ mới. Làm trước ngày sau lúc nào cũng được.`}
      />
      <div className="mb-5 flex items-center gap-3">
        <Progress value={(finished / required.length) * 100} label="Sprint progress" />
        <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
          {finished}/{required.length} việc chính
        </span>
      </div>

      <div className="space-y-4">
        {EXAM_DAYS.map((d) => (
          <Card key={d.date} className={cn(d.date === today && 'border-primary ring-2 ring-primary/25')} data-day={d.date}>
            <CardHeader className="pb-2">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                {d.label}
                {d.date === today && <Badge variant="accent">Hôm nay</Badge>}
              </CardTitle>
              <CardDescription>{d.goal}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5">
                {d.tasks.map((t) => (
                  <li key={t.id}>
                    <Link to={`/thi-19-12/${t.id}`} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 transition-colors hover:border-primary">
                      {done.has(t.id) ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Đã xong" /> : <Circle className="size-5 shrink-0 text-muted-foreground" aria-label="Chưa làm" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{t.title}</span>
                        <span className="block text-xs text-muted-foreground">{t.detail}</span>
                      </span>
                      {t.optional && <Badge variant="outline">Nếu còn giờ</Badge>}
                      <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
                        <Clock className="size-3.5" aria-hidden /> {t.minutes}′
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        <details className="rounded-xl border bg-card px-4 py-3">
          <summary className="cursor-pointer font-medium">Khung bài của thầy (xem lại trước khi thi)</summary>
          <div className="mt-3 space-y-4">
            {EXAM_TYPES.map((type) => (
              <div key={type.id}>
                <p className="text-sm font-semibold">{type.name_vi}</p>
                <p className="mb-1 text-xs text-muted-foreground">{type.plan_vi}</p>
                {[1, 2, 3, 4].map((p) => (
                  <p key={p} className="mb-1 font-mono text-[12px] leading-relaxed" lang="en">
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
        <p className="text-xs text-muted-foreground">
          Bốn đề Task 2 lấy từ{' '}
          <a href="https://zim.vn/de-thi-ielts-writing-2026" target="_blank" rel="noreferrer" className="underline">
            bộ đề 2026 do ZIM tổng hợp
          </a>{' '}
          (không phải đề IELTS công bố). Ba đề Task 1 là đề luyện của LinguaFlow, có sẵn hình. Phần đã làm được đánh dấu trên máy này; bài tự viết được lưu vào mục Writing.
        </p>
      </div>
    </>
  );
}
