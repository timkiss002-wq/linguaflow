import { ArrowRight, BookOpenCheck, Lock, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { ProgressRing } from '@/components/ProgressRing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useHskCards, useHskSettings, useStartHsk, useUnlockMore, useUpdateHskSettings } from '@/features/hsk/api';
import { toUserMessage } from '@/lib/errors';
import { BATCH, DEFAULT_HSK_SETTINGS, progress, today, unlockStep } from '@/lib/hsk/plan';
import { SEEDED } from '@/lib/hsk/words';

const GOALS = [10, 15, 20, 30, 40];

export default function ZhHomePage() {
  const book = useHskBook();
  const cards = useHskCards();
  const settings = useHskSettings();
  const start = useStartHsk();
  const unlock = useUnlockMore();
  const update = useUpdateHskSettings();

  const failed = book.error ?? cards.error ?? settings.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch(), settings.refetch()])} />;
  if (!book.data || !cards.data || settings.data === undefined) return <Skeleton className="h-96" />;

  if (settings.data === null) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Học chữ Hán HSK4 – HSK6" description="Nhớ nghĩa, nhớ âm nhưng nhìn chữ chưa nhận ra? Ở đây mỗi từ được luyện bằng cách gõ lại mặt chữ, ôn theo lịch lặp lại ngắt quãng." />
        <Card className="space-y-4 p-6">
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>Mỗi ngày {DEFAULT_HSK_SETTINGS.daily_new} từ mới theo đúng thứ tự trong sheet của bạn, học {BATCH} từ một lượt.</li>
            <li>5 bước: nghe → gõ chữ Hán · xem nghĩa tiếng Việt → gõ · nhìn chữ Hán → gõ lại đúng chữ đó · chọn chữ đúng trong câu · điền chữ vào câu.</li>
            <li>
              {SEEDED} từ HSK4 đầu tiên (爱情 → {book.data.byId.get(`h4-${String(SEEDED).padStart(4, '0')}`)?.hz}) coi như đã học: vào ôn luôn, mỗi ngày 20 từ trong {Math.ceil(SEEDED / 20)} ngày. Từ mới bắt đầu từ từ thứ {SEEDED + 1}.
            </li>
            <li>Học xong 20 từ mà còn muốn học thì bấm “Mở khóa thêm” để lấy 20 từ của ngày hôm sau.</li>
          </ul>
          <Button size="lg" disabled={start.isPending} onClick={() => start.mutate(undefined, { onError: (e) => toast.error(toUserMessage(e)) })}>
            <Sparkles /> Bắt đầu
          </Button>
        </Card>
      </div>
    );
  }

  const s = settings.data;
  const t = today(book.data, cards.data, s);
  const levels = progress(book.data, cards.data);
  const started = cards.data.length;
  const hard = [...cards.data].filter((c) => c.lapses > 0).sort((a, b) => b.lapses - a.lapses).slice(0, 8);
  const reviewBatch = Math.min(BATCH, t.due.length);

  return (
    <div className="space-y-6">
      <PageHeader title="Hôm nay" description="Ôn từ đến hạn trước, rồi học từ mới. Mỗi lượt 10 từ, qua 5 bước." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4 p-6" data-testid="zh-review">
          <div className="flex items-start gap-4">
            <ProgressRing value={t.reviewedToday} max={Math.max(1, t.reviewedToday + t.due.length)} size={72}>
              <RotateCcw className="size-5 text-primary" />
            </ProgressRing>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">Ôn tập</h2>
              <p className="text-sm text-muted-foreground">
                {t.due.length ? (
                  <>
                    <b className="text-foreground">{t.due.length}</b> từ đến hạn · đã ôn {t.reviewedToday} từ hôm nay
                  </>
                ) : (
                  <>Không còn từ nào đến hạn{t.reviewedToday ? ` · đã ôn ${t.reviewedToday} từ hôm nay` : ''}.</>
                )}
              </p>
            </div>
          </div>
          {t.due.length > 0 ? (
            <Button asChild size="lg" className="mt-auto">
              <Link to="/zh/hoc/on">
                Ôn {t.due.length} từ ({Math.ceil(t.due.length / BATCH)} lượt × {reviewBatch}) <ArrowRight />
              </Link>
            </Button>
          ) : (
            <p className="mt-auto rounded-lg bg-success/10 px-3 py-2 text-sm text-success">Xong phần ôn hôm nay.</p>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-6" data-testid="zh-new">
          <div className="flex items-start gap-4">
            <ProgressRing value={t.newDone} max={Math.max(1, t.newAllowed)} size={72}>
              <span className="text-sm font-semibold tabular-nums">
                {t.newDone}/{t.newAllowed}
              </span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">Từ mới</h2>
              <p className="text-sm text-muted-foreground">
                Mục tiêu{' '}
                <select
                  className="rounded border bg-background px-1 py-0.5 text-foreground"
                  value={s.daily_new}
                  aria-label="Số từ mới mỗi ngày"
                  onChange={(e) => update.mutate({ ...s, daily_new: Number(e.target.value) }, { onError: (err) => toast.error(toUserMessage(err)) })}
                >
                  {[...new Set([...GOALS, s.daily_new])].sort((a, b) => a - b).map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>{' '}
                từ/ngày{t.newAllowed > s.daily_new ? ` · đã mở khóa thêm ${t.newAllowed - s.daily_new}` : ''}
              </p>
              {t.nextNew.length > 0 && (
                <p className="mt-1 truncate text-lg" lang="zh" title="Các từ tiếp theo">
                  {t.nextNew
                    .slice(0, 10)
                    .map((id) => book.data.byId.get(id)?.hz)
                    .join('、')}
                </p>
              )}
            </div>
          </div>
          {t.nextNew.length > 0 ? (
            <Button asChild size="lg" className="mt-auto" variant={t.due.length ? 'outline' : 'default'}>
              <Link to="/zh/hoc/moi">
                <BookOpenCheck /> Học {Math.min(BATCH, t.nextNew.length)} từ mới <ArrowRight />
              </Link>
            </Button>
          ) : started >= book.data.all.length ? (
            <p className="mt-auto text-sm text-muted-foreground">Đã học hết danh sách HSK4 – HSK6.</p>
          ) : (
            <div className="mt-auto space-y-2">
              <p className="flex items-center gap-1.5 text-sm text-success">
                <Lock className="size-4" /> Đủ {t.newAllowed} từ mới hôm nay.
              </p>
              <Button variant="outline" className="w-full" disabled={unlock.isPending} onClick={() => unlock.unlock(s).catch((e) => toast.error(toUserMessage(e)))}>
                <Unlock /> Mở khóa thêm {unlockStep(s)} từ (của ngày mai)
              </Button>
            </div>
          )}
        </Card>
      </div>

      <Card className="space-y-4 p-6">
        <h2 className="font-semibold">Tiến độ</h2>
        {levels.map((l) => (
          <div key={l.level} className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="font-medium">HSK{l.level}</span>
              <span className="tabular-nums text-muted-foreground">
                đã học {l.started}/{l.total} · thuộc {l.mastered}
              </span>
            </div>
            <Progress value={(l.started / l.total) * 100} label={`Tiến độ HSK${l.level}`} />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">“Thuộc” = khoảng ôn từ 21 ngày trở lên. Lịch ôn dùng cùng cài đặt với phần tiếng Anh (Cài đặt → Ôn tập).</p>
      </Card>

      {hard.length > 0 && (
        <Card className="space-y-3 p-6">
          <h2 className="font-semibold">Từ hay quên mặt chữ</h2>
          <div className="flex flex-wrap gap-2">
            {hard.map((c) => {
              const w = book.data.byId.get(c.word_id);
              return (
                w && (
                  <span key={c.word_id} className="rounded-lg border px-3 py-1.5" title={`${w.py} — ${w.vi} · quên ${c.lapses} lần`}>
                    <span className="text-lg" lang="zh">
                      {w.hz}
                    </span>{' '}
                    <span className="text-xs text-muted-foreground">×{c.lapses}</span>
                  </span>
                )
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
