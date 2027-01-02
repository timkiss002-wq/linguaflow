import { ArrowRight, BookOpenCheck, GraduationCap, Languages, Lock, RotateCcw, Sparkles, TextCursorInput, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FeatureTiles, type Tile } from '@/features/path/FeatureTiles';
import { Bar, ContinueHero, HubHeader, TaskRow } from '@/features/hub/Hub';
import { useHskBook, useHskSettings, useLearnToday, useLearntWords, useStartHsk, useUnlockMore, useUpdateHskSettings, useZhToday } from '@/features/hsk/api';
import { answeredWords } from '@/features/hsk/notebook';
import { NOTEBOOK_PATHS } from '@/features/study/context';
import { useVocabulary } from '@/features/vocabulary/api';
import { toUserMessage } from '@/lib/errors';
import { arrangeToday, PER_DAY as ARRANGE_PER_DAY } from '@/lib/hsk/arrange';
import { gapToday, PER_DAY } from '@/lib/hsk/gap';
import { BATCH, DEFAULT_HSK_SETTINGS, progress, unlockStep } from '@/lib/hsk/plan';
import { todayKey } from '@/lib/roadmap/plan';

const GOALS = [10, 15, 20, 30, 40];
const GAP_DAY = '/zh/duc-lo/hom-nay';
const ARRANGE_DAY = '/zh/ngu-phap/hom-nay';

const TILES: Tile[] = [
  { to: '/zh/lo-trinh', label: 'Lộ trình', note: 'HSK3 → HSK6', glyph: '路' },
  { to: '/zh/tu-vung', label: 'Từ vựng', note: 'Sổ từ của bạn', glyph: '词' },
  { to: '/zh/on-tap', label: 'Ôn tập', note: 'Thẻ đến hạn', glyph: '✓', warm: true },
  { to: '/zh/ngu-phap', label: 'Ngữ pháp', note: 'Sắp xếp câu', glyph: '句' },
  { to: '/zh/hoi-thoai', label: 'Hội thoại', note: '24 tình huống', glyph: '话' },
  { to: '/zh/hskk', label: 'HSKK', note: 'Luyện nói bằng gõ', glyph: '说' },
];

export default function ZhHomePage() {
  const book = useHskBook();
  const learnt = useLearntWords();
  const vocab = useVocabulary();
  const plan = useZhToday();
  const settings = useHskSettings();
  const learn = useLearnToday();
  const start = useStartHsk();
  const unlock = useUnlockMore();
  const update = useUpdateHskSettings();

  if (plan.error) return <ErrorState error={plan.error} onRetry={() => void plan.refetch()} />;
  if (!book.data || !learnt.data || !plan.data || settings.data === undefined) return <Skeleton className="h-96" />;

  if (settings.data === null) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Học chữ Hán HSK 3.0 tới HSK6" description="Nhớ nghĩa, nhớ âm nhưng nhìn chữ chưa nhận ra? Ở đây mỗi từ được nhận mặt chữ rồi gõ lại, ôn theo lịch lặp lại ngắt quãng như phần tiếng Anh." />
        <Card className="space-y-4 p-6">
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>Mỗi ngày {DEFAULT_HSK_SETTINGS.daily_new} từ mới theo lộ trình, học {BATCH} từ một lượt, mỗi lượt một chủ đề. Từ nào học cũng nằm trong Sổ từ.</li>
            <li>3 bước: nhìn chữ Hán chọn nghĩa · đọc đoạn văn chọn đáp án A/B/C · nhìn nghĩa gõ lại chữ Hán. Pinyin chỉ hiện sau khi trả lời.</li>
            <li>Danh sách theo đề thi HSK 3.0 (dùng từ 12/2026): từ HSK3 còn thiếu, rồi HSK4, HSK5, HSK6. Từ bạn đã biết từ trước thì không học lại.</li>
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
  const t = plan.data;
  const levels = progress(book.data, learnt.data);
  // every word learnt in the notebook, also those that are not on the road
  const mine = answeredWords(vocab.data ?? []);
  const hard = mine.filter((w) => w.lapses > 0).sort((a, b) => b.lapses - a.lapses).slice(0, 8);
  // the lessons the next new words come from
  const nextLessons = [...new Set(t.next.flatMap((hz) => book.data.byId.get(book.data.idOf.get(hz) ?? '')?.lesson ?? []))].slice(0, 2).map((n) => book.data.lessons[n - 1]!);
  const reviewBatch = Math.min(BATCH, t.due);
  const reviewDone = t.due === 0;
  const newDone = t.newLeft === 0;
  const gap = gapToday(todayKey());
  const arrange = arrangeToday(todayKey());
  const done = Number(reviewDone) + Number(newDone) + Number(gap.finished) + Number(arrange.finished);
  const total = levels.reduce((n, l) => n + l.total, 0);
  const knownAll = levels.reduce((n, l) => n + l.known + l.started, 0);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <HubHeader chip={<><GraduationCap className="size-4" aria-hidden /> Đã học {mine.length} từ</>} />
        <ContinueHero
          done={done}
          total={4}
          next={
            !reviewDone
              ? { title: `Ôn ${t.due} từ đến hạn`, detail: `${Math.ceil(t.due / BATCH)} lượt, mỗi lượt ${reviewBatch} từ`, to: NOTEBOOK_PATHS.zh.review }
              : !newDone
                ? { title: `Học ${t.newLeft} từ mới`, detail: nextLessons.length ? nextLessons.map((l) => `Bài ${l.n}: ${l.topic}`).join(' · ') : `Hôm nay ${t.newDone}/${t.newAllowed} từ mới`, ...learn }
                : !gap.finished
                  ? { title: `Đục lỗ ${gap.total - gap.done} câu`, detail: 'Kéo từ vào câu, chỉ dùng những từ bạn đã học', to: GAP_DAY }
                  : !arrange.finished
                    ? { title: `Sắp xếp ${arrange.total - arrange.done} câu`, detail: 'Một điểm ngữ pháp, rồi kéo các mảnh thành câu', to: ARRANGE_DAY }
                    : undefined
          }
          finishedDetail={t.listDone ? 'Đã học hết lộ trình tới HSK6.' : 'Muốn học thêm thì bấm “Mở khóa thêm” ở phần từ mới bên dưới.'}
        />
        <FeatureTiles tiles={TILES} />

        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5" aria-labelledby="zh-today">
          <h2 id="zh-today" className="text-lg font-bold">
            Kế hoạch hôm nay
            <span className="ml-2 rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold tabular-nums">{done}/4</span>
          </h2>

          <TaskRow testId="zh-review" icon={RotateCcw} tone="amber" area="Ôn tập · làm trước" title="Ôn từ đến hạn" done={reviewDone} next={!reviewDone}>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.due ? (
                <>
                  <b className="text-foreground">{t.due}</b> từ đến hạn · đã ôn {t.reviewedToday} từ hôm nay
                </>
              ) : (
                <>Không còn từ nào đến hạn{t.reviewedToday ? ` · đã ôn ${t.reviewedToday} từ hôm nay` : ''}.</>
              )}
            </p>
            {!reviewDone && (
              <Button asChild size="sm" className="mt-3">
                <Link to={NOTEBOOK_PATHS.zh.review}>
                  Ôn {t.due} từ ({Math.ceil(t.due / BATCH)} lượt × {reviewBatch}) <ArrowRight />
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
            {!newDone ? (
              <>
                {nextLessons.length > 0 && <p className="mt-2 text-sm font-medium">{nextLessons.map((l) => `Bài ${l.n}: ${l.topic}`).join(' · ')}</p>}
                <p className="mt-1.5 truncate rounded-lg bg-muted/60 px-3 py-2 text-lg" lang="zh" title="Các từ tiếp theo">
                  {t.next.slice(0, 10).join('、')}
                </p>
                <Button size="sm" className="mt-3" variant={reviewDone ? 'default' : 'outline'} onClick={learn.go} disabled={learn.busy}>
                  Học {t.newLeft} từ mới <ArrowRight />
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">Các từ này được lưu vào Sổ từ, rồi học ở trang Ôn tập.</p>
              </>
            ) : t.listDone ? (
              <p className="mt-2 text-sm">Đã học hết lộ trình tới HSK6.</p>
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

          <TaskRow testId="zh-gap-task" icon={TextCursorInput} tone="rose" area={`Đục lỗ · ${gap.done}/${gap.total}`} title="Điền từ vào câu" done={gap.finished} next={reviewDone && newDone && !gap.finished}>
            <p className="mt-1 text-sm text-muted-foreground">
              {gap.finished ? `Xong hôm nay, mai có ${PER_DAY} câu tiếp.` : `Mỗi ngày ${PER_DAY} câu, chỉ có từ bạn đã biết và những từ đã học trong Sổ từ.`}
            </p>
            {!gap.finished && (
              <Button asChild size="sm" className="mt-3" variant={reviewDone && newDone ? 'default' : 'outline'}>
                <Link to={GAP_DAY}>
                  {gap.done ? 'Làm tiếp' : `Làm ${gap.total} câu`} <ArrowRight />
                </Link>
              </Button>
            )}
          </TaskRow>

          <TaskRow testId="zh-arrange-task" icon={Languages} tone="sky" area={`Ngữ pháp · ${arrange.done}/${arrange.total}`} title="Sắp xếp câu" done={arrange.finished} next={reviewDone && newDone && gap.finished && !arrange.finished}>
            <p className="mt-1 text-sm text-muted-foreground">
              {arrange.finished ? `Xong hôm nay, mai có ${ARRANGE_PER_DAY} câu tiếp.` : `Học một điểm ngữ pháp rồi kéo thả ${ARRANGE_PER_DAY} câu, như phần viết của đề HSK.`}
            </p>
            {!arrange.finished && (
              <Button asChild size="sm" className="mt-3" variant={reviewDone && newDone && gap.finished ? 'default' : 'outline'}>
                <Link to={ARRANGE_DAY}>
                  {arrange.done ? 'Làm tiếp' : `Làm ${arrange.total} câu`} <ArrowRight />
                </Link>
              </Button>
            )}
          </TaskRow>
        </section>
      </div>

      <aside className="space-y-5">
        <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-label="Tiến độ">
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums">{total ? Math.floor((knownAll / total) * 100) : 0}%</span>
            <span className="text-sm text-muted-foreground">chặng đường tới HSK6</span>
          </p>
          <div className="mt-4 space-y-3">
            {levels.map((l, i) => (
              <div key={l.level}>
                <Bar label={l.level === 3 ? 'HSK1–3' : `HSK${l.level}`} note={`${l.known + l.started}/${l.total} từ`} value={l.known + l.started} max={l.total} bar={['bg-primary', 'bg-warm', 'bg-violet-500', 'bg-rose-500'][i % 4]} />
                <p className="mt-0.5 text-xs text-muted-foreground">
                  biết từ trước {l.known} · học ở đây {l.started}/{l.total - l.known} · thuộc {l.mastered}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Số từ theo đề thi HSK 3.0. “Biết từ trước” là từ lộ trình không dạy lại (
            <Link to="/zh/lo-trinh" className="underline underline-offset-2">
              xem danh sách
            </Link>
            ). “Thuộc” = khoảng ôn từ 21 ngày trở lên. Lịch ôn dùng cùng cài đặt với phần tiếng Anh (Cài đặt → Ôn tập).
          </p>
        </section>

        {hard.length > 0 && (
          <section className="rounded-2xl border bg-card p-5 shadow-soft">
            <h2 className="font-semibold">Từ hay quên mặt chữ</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {hard.map((w) => (
                <span key={w.id} className="rounded-xl border bg-muted/40 px-3 py-1.5" title={`${w.reading ?? ''} — ${w.meaning_vi ?? ''} · quên ${w.lapses} lần`}>
                  <span className="text-lg" lang="zh">
                    {w.term}
                  </span>{' '}
                  <span className="text-xs text-muted-foreground">×{w.lapses}</span>
                </span>
              ))}
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
