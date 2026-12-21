import { ArrowRight, BookA, BookOpenCheck, GraduationCap, Languages, Lock, MessagesSquare, RotateCcw, Sparkles, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FeatureTiles, type Tile } from '@/features/path/FeatureTiles';
import { Bar, ContinueHero, HubHeader, TaskRow } from '@/features/hub/Hub';
import { useHskBook, useHskCards, useHskSettings, useStartHsk, useUnlockMore, useUpdateHskSettings } from '@/features/hsk/api';
import { toUserMessage } from '@/lib/errors';
import { BATCH, DEFAULT_HSK_SETTINGS, progress, today, unlockStep } from '@/lib/hsk/plan';
import { SEEDED } from '@/lib/hsk/words';

const GOALS = [10, 15, 20, 30, 40];

const TILES: Tile[] = [
  { to: '/zh/tu-vung', label: 'Từ vựng', note: 'Danh sách HSK4 – HSK6', icon: BookA, bg: 'from-sky-500 to-sky-700' },
  { to: '/zh/ngu-phap', label: 'Ngữ pháp', note: 'Sắp xếp câu', icon: Languages, bg: 'from-violet-500 to-violet-700' },
  { to: '/zh/hskk', label: 'HSKK', note: 'Luyện nói bằng gõ', icon: MessagesSquare, bg: 'from-rose-500 to-rose-700' },
];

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
            <li>3 bước: nghe → gõ chữ Hán · nhìn chữ Hán → gõ lại đúng chữ đó · điền chữ Hán vào câu (không gợi ý, trừ khi bấm xem nghĩa tiếng Việt).</li>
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
  const reviewDone = t.due.length === 0;
  const newDone = t.nextNew.length === 0;
  const total = levels.reduce((n, l) => n + l.total, 0);
  const learntAll = levels.reduce((n, l) => n + l.started, 0);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <HubHeader chip={<><GraduationCap className="size-4" aria-hidden /> Đã học {started} từ</>} />
        <ContinueHero
          done={Number(reviewDone) + Number(newDone)}
          total={2}
          next={
            !reviewDone
              ? { title: `Ôn ${t.due.length} từ đến hạn`, detail: `${Math.ceil(t.due.length / BATCH)} lượt, mỗi lượt ${reviewBatch} từ`, to: '/zh/hoc/on' }
              : !newDone
                ? { title: `Học ${Math.min(BATCH, t.nextNew.length)} từ mới`, detail: `Hôm nay ${t.newDone}/${t.newAllowed} từ mới`, to: '/zh/hoc/moi' }
                : undefined
          }
          finishedDetail={started >= book.data.all.length ? 'Đã học hết danh sách HSK4 – HSK6.' : 'Muốn học thêm thì bấm “Mở khóa thêm” ở phần từ mới bên dưới.'}
        />
        <FeatureTiles tiles={TILES} />

        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5" aria-labelledby="zh-today">
          <h2 id="zh-today" className="text-lg font-bold">
            Kế hoạch hôm nay
            <span className="ml-2 rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold tabular-nums">{Number(reviewDone) + Number(newDone)}/2</span>
          </h2>

          <TaskRow testId="zh-review" icon={RotateCcw} tone="amber" area="Ôn tập · làm trước" title="Ôn từ đến hạn" done={reviewDone} next={!reviewDone}>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.due.length ? (
                <>
                  <b className="text-foreground">{t.due.length}</b> từ đến hạn · đã ôn {t.reviewedToday} từ hôm nay
                </>
              ) : (
                <>Không còn từ nào đến hạn{t.reviewedToday ? ` · đã ôn ${t.reviewedToday} từ hôm nay` : ''}.</>
              )}
            </p>
            {!reviewDone && (
              <Button asChild size="sm" className="mt-3">
                <Link to="/zh/hoc/on">
                  Ôn {t.due.length} từ ({Math.ceil(t.due.length / BATCH)} lượt × {reviewBatch}) <ArrowRight />
                </Link>
              </Button>
            )}
          </TaskRow>

          <TaskRow testId="zh-new" icon={BookOpenCheck} tone="teal" area={`Từ mới · ${t.newDone}/${t.newAllowed}`} title="Học từ mới" done={newDone} next={reviewDone && !newDone}>
            <p className="mt-1 text-sm text-muted-foreground">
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
            {t.nextNew.length > 0 ? (
              <>
                <p className="mt-2 truncate rounded-lg bg-muted/60 px-3 py-2 text-lg" lang="zh" title="Các từ tiếp theo">
                  {t.nextNew
                    .slice(0, 10)
                    .map((id) => book.data.byId.get(id)?.hz)
                    .join('、')}
                </p>
                <Button asChild size="sm" className="mt-3" variant={reviewDone ? 'default' : 'outline'}>
                  <Link to="/zh/hoc/moi">
                    Học {Math.min(BATCH, t.nextNew.length)} từ mới <ArrowRight />
                  </Link>
                </Button>
              </>
            ) : started >= book.data.all.length ? (
              <p className="mt-2 text-sm">Đã học hết danh sách HSK4 – HSK6.</p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="flex items-center gap-1.5 text-sm text-success">
                  <Lock className="size-4" /> Đủ {t.newAllowed} từ mới hôm nay.
                </p>
                <Button size="sm" variant="outline" disabled={unlock.isPending} onClick={() => unlock.unlock(s).catch((e) => toast.error(toUserMessage(e)))}>
                  <Unlock /> Mở khóa thêm {unlockStep(s)} từ (của ngày mai)
                </Button>
              </div>
            )}
          </TaskRow>
        </section>
      </div>

      <aside className="space-y-5">
        <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-label="Tiến độ">
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums">{total ? Math.floor((learntAll / total) * 100) : 0}%</span>
            <span className="text-sm text-muted-foreground">chặng đường HSK4 – HSK6</span>
          </p>
          <div className="mt-4 space-y-3">
            {levels.map((l, i) => (
              <div key={l.level}>
                <Bar label={`HSK${l.level}`} note={`${l.started}/${l.total} từ`} value={l.started} max={l.total} bar={['bg-primary', 'bg-warm', 'bg-violet-500'][i % 3]} />
                <p className="mt-0.5 text-xs text-muted-foreground">thuộc {l.mastered}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">“Thuộc” = khoảng ôn từ 21 ngày trở lên. Lịch ôn dùng cùng cài đặt với phần tiếng Anh (Cài đặt → Ôn tập).</p>
        </section>

        {hard.length > 0 && (
          <section className="rounded-2xl border bg-card p-5 shadow-soft">
            <h2 className="font-semibold">Từ hay quên mặt chữ</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {hard.map((c) => {
                const w = book.data.byId.get(c.word_id);
                return (
                  w && (
                    <span key={c.word_id} className="rounded-xl border bg-muted/40 px-3 py-1.5" title={`${w.py} — ${w.vi} · quên ${c.lapses} lần`}>
                      <span className="text-lg" lang="zh">
                        {w.hz}
                      </span>{' '}
                      <span className="text-xs text-muted-foreground">×{c.lapses}</span>
                    </span>
                  )
                );
              })}
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
