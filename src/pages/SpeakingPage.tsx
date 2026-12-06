import { ArrowLeft, ArrowRight, Brain, CalendarClock, CheckCircle2, Circle, Eye, EyeOff, Mic, Repeat, Volume2 } from 'lucide-react';
import { Memorize } from '@/features/speaking/Memorize';
import { memorizedOf, unitById, unitsOf } from '@/lib/speaking/memorize';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { useSpeech } from '@/features/audio/useSpeech';
import { OutlineOrder } from '@/features/speaking/OutlineOrder';
import { Highlight, SpeakRunner } from '@/features/speaking/SpeakRunner';
import { METHODS, STEPS, TOPICS, progressOf, saveStep, sectionDone, stepPoints, topicById, topicProgress, type SpeakSection, type SpeakTopic, type Step } from '@/lib/speaking';
import { cn } from '@/lib/utils';
import { award } from '@/lib/writing-daily';
import { todayKey } from '@/lib/roadmap/plan';
import { clearWrong, markLearned, markReviewed, nextReview, recordWrong, stageOf, wrongLines, INTERVALS } from '@/lib/speaking/srs';

/** /speaking — topics · /speaking/:topicId — cue card and questions · /speaking/:topicId/:sectionId — the 3 steps of one answer. */
export default function SpeakingPage() {
  const { topicId, sectionId, unitId } = useParams();
  const [search] = useSearchParams();
  if (!topicId) return <Hub />;
  const topic = topicById(topicId);
  if (!topic)
    return (
      <EmptyState
        icon={Mic}
        title="Không tìm thấy chủ đề này"
        action={
          <Button asChild variant="outline">
            <Link to="/speaking">Về Speaking</Link>
          </Button>
        }
      />
    );
  if (unitId) {
    const unit = unitById(topic.id, unitId);
    if (unit) return <MemorizePage key={unit.id} topic={topic} unitId={unit.id} />;
  }
  if (sectionId === 'on-tap-chu-de') return <TopicReview topic={topic} />;
  const section = sectionId ? topic.sections.find((s) => s.id === sectionId) : undefined;
  if (section && search.has('on-tap')) return <Review key={section.id} topic={topic} section={section} />;
  return section ? <Practice key={section.id} topic={topic} section={section} /> : <TopicView topic={topic} />;
}

function Hub() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Speaking · luyện tư duy + nghe + dịch"
        description="Mỗi câu trả lời đi qua 3 bước: xếp dàn ý theo một phương pháp tư duy, nghe chậm (0,7×) và gõ lại từng câu, rồi dịch từng câu từ tiếng Việt. Sai thì phải gõ lại câu đúng mới qua câu tiếp, như luyện từ mới."
      />
      <ul className="grid gap-3 md:grid-cols-2">
        {TOPICS.map((t) => {
          const p = topicProgress(t);
          return (
            <li key={t.id}>
              <Link to={`/speaking/${t.id}`} className="block rounded-xl border bg-card p-4 hover:border-primary/40">
                <p className="text-xs text-muted-foreground">Part 2 + Part 3</p>
                <p className="mt-0.5 font-semibold">{t.title}</p>
                <p className="mt-1 text-sm text-muted-foreground" lang="en">
                  {t.cue}
                </p>
                <p className="mt-2 text-xs font-medium tabular-nums">
                  Xong {p.done}/{p.total} câu trả lời
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
      <section className="space-y-2 rounded-xl border bg-muted/30 p-4" aria-labelledby="methods">
        <h2 id="methods" className="flex items-center gap-1.5 text-sm font-semibold">
          <Brain className="size-4" aria-hidden /> Các phương pháp tư duy
        </h2>
        <ul className="grid gap-2 text-sm md:grid-cols-2">
          {Object.entries(METHODS)
            .filter(([k]) => k !== 'cue' && k !== 'short')
            .map(([k, m]) => (
              <li key={k}>
                <b>{m.name}:</b> <span className="text-muted-foreground">{m.how}</span>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function TopicView({ topic }: { topic: SpeakTopic }) {
  const parts = [1, 2, 3] as const;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/speaking" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Speaking
      </Link>
      <header className="rounded-xl border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">Cue card · Part 2</p>
        <h1 className="mt-1 text-xl font-bold" lang="en">
          {topic.cue}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">You should say:</p>
        <ul className="list-disc pl-5 text-sm" lang="en">
          {topic.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </header>
      {topicProgress(topic).done === topicProgress(topic).total && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/5 p-4">
          <p className="text-sm font-medium">Đã học xong cả chủ đề — tự nói lại toàn bộ để ôn.</p>
          <Button asChild>
            <Link to={`/speaking/${topic.id}/on-tap-chu-de`}>
              <Repeat /> Ôn cả chủ đề
            </Link>
          </Button>
        </div>
      )}
      <section className="space-y-2" aria-labelledby="memorize">
        <h2 id="memorize" className="flex items-center gap-1.5 text-sm font-semibold">
          <EyeOff className="size-4" aria-hidden /> Học thuộc · chữ biến mất dần
        </h2>
        <p className="text-xs text-muted-foreground">Lượt 1 đọc câu mẫu đầy đủ, các lượt sau chữ bị ẩn dần (30% → 60% → chữ cái đầu → chỉ còn dàn ý); bạn tự nhớ và nói to.</p>
        <ul className="flex flex-wrap gap-2">
          {unitsOf(topic).map((u) => {
            const m = memorizedOf(topic.id, u.id);
            return (
              <li key={u.id}>
                <Link
                  to={`/speaking/${topic.id}/thuoc/${u.id}`}
                  className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:border-primary/40', m && 'border-success/50 bg-success/5')}
                  title={u.title}
                >
                  {m && <CheckCircle2 className="size-3.5 text-success" aria-label="đã học thuộc" />}
                  {u.id === 'p2' ? 'Part 2 (cả bài)' : `Part ${u.part} · ${u.title.length > 38 ? `${u.title.slice(0, 36)}…` : u.title}`}
                  {m && m.times > 1 && <span className="text-xs text-muted-foreground">×{m.times}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      {parts.map((part) => (
        <section key={part} className="space-y-2" aria-labelledby={`part-${part}`}>
          <h2 id={`part-${part}`} className="text-sm font-semibold">
            {part === 1 ? 'Part 1 · câu hỏi ngắn' : part === 2 ? 'Part 2 · câu trả lời mẫu chia theo gợi ý' : 'Part 3 · mỗi câu hỏi một phương pháp tư duy'}
          </h2>
          <ul className="space-y-2">
            {topic.sections
              .filter((s) => s.part === part)
              .map((s) => {
                const pr = progressOf(topic.id, s.id);
                return (
                  <li key={s.id}>
                    <Link to={`/speaking/${topic.id}/${s.id}`} className="flex items-start gap-3 rounded-xl border bg-card p-3 hover:border-primary/40">
                      {sectionDone(topic.id, s.id) ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="đã xong" /> : <Circle className="mt-0.5 size-5 shrink-0 text-input" aria-label="chưa xong" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium" lang="en">
                          {s.question}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {METHODS[s.method].name} · {STEPS.filter((x) => pr[x.id]).length}/3 bước
                          {nextReview(`${topic.id}:${s.id}`) && ` · ôn lần ${stageOf(`${topic.id}:${s.id}`) + 1}/${INTERVALS.length} ngày ${nextReview(`${topic.id}:${s.id}`)!.slice(8, 10)}/${nextReview(`${topic.id}:${s.id}`)!.slice(5, 7)}`}
                        </span>
                      </span>
                      <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Practice({ topic, section }: { topic: SpeakTopic; section: SpeakSection }) {
  const firstOpen = STEPS.find((s) => !progressOf(topic.id, section.id)[s.id])?.id ?? 'think';
  const [step, setStep] = useState<Step>(firstOpen);
  const [round, setRound] = useState(0);
  /** steps the learner chose to do again; a finished step otherwise shows its result instead of starting over */
  const [redo, setRedo] = useState<Step[]>([]);
  const speech = useSpeech('en');
  const pr = progressOf(topic.id, section.id);
  const idx = topic.sections.indexOf(section);
  const nextSection = topic.sections[idx + 1];
  const full = section.lines.map((l) => l.en[0]).join(' ');

  const finish = (s: Step) => (score: number, total: number, wrong: number[] = []) => {
    saveStep(topic.id, section.id, s, score, total);
    const key = `${topic.id}:${section.id}`;
    recordWrong(key, wrong, todayKey());
    if (sectionDone(topic.id, section.id)) markLearned(key, todayKey());
    const got = award(`speak:${topic.id}:${section.id}:${s}`, { sentences: score * 5, done: 10, perfect: 0, streak: 0, total: stepPoints(score) });
    if (got) toast.success(`+${got} điểm`, { description: `${score}/${total} đúng ngay lần đầu` });
    setRedo((r) => r.filter((x) => x !== s));
    setRound((n) => n + 1);
  };
  const showDone = !!pr[step] && !redo.includes(step);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/speaking/${topic.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> {topic.title}
      </Link>
      <header>
        <p className="text-xs font-medium text-muted-foreground">
          Part {section.part} · {METHODS[section.method].name}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight" lang="en">
          {section.question}
        </h1>
        <p className="text-sm text-muted-foreground">{section.questionVi}</p>
      </header>

      <nav className="flex flex-wrap gap-2" aria-label="Các bước">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm', step === s.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
            aria-current={step === s.id ? 'step' : undefined}
          >
            {pr[s.id] ? <CheckCircle2 className="size-4" aria-hidden /> : <span className="tabular-nums">{i + 1}.</span>} {s.name}
            {pr[s.id] && <span className="text-xs opacity-80 tabular-nums">{pr[s.id]!.score}/{pr[s.id]!.total}</span>}
          </button>
        ))}
      </nav>

      {showDone && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/5 p-4">
          <p className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="size-5 text-success" aria-hidden /> Đã xong bước này · {pr[step]!.score}/{pr[step]!.total} câu đúng ngay lần đầu
            {sectionDone(topic.id, section.id) && ' · xong cả câu hỏi'}
          </p>
          <Button variant="outline" size="sm" onClick={() => setRedo((r) => [...r, step])}>
            <Repeat /> Làm lại bước này
          </Button>
        </div>
      )}

      <div key={`${step}:${round}`} hidden={showDone}>
        {!showDone && step === 'think' && <OutlineOrder section={{ ...section, key: `${topic.id}:${section.id}` }} onDone={finish('think')} />}
        {!showDone && step === 'listen' && <SpeakRunner lines={section.lines} mode="listen" onFinish={finish('listen')} />}
        {!showDone && step === 'translate' && <SpeakRunner lines={section.lines} mode="translate" onFinish={finish('translate')} />}
      </div>

      {pr[step] && (
        <div className="flex flex-wrap justify-end gap-2">
          {STEPS.findIndex((s) => s.id === step) < STEPS.length - 1 ? (
            <Button autoFocus onClick={() => setStep(STEPS[STEPS.findIndex((s) => s.id === step) + 1]!.id)}>
              Sang bước tiếp <ArrowRight />
            </Button>
          ) : (
            nextSection && (
              <Button asChild>
                <Link autoFocus to={`/speaking/${topic.id}/${nextSection.id}`}>
                  Câu hỏi tiếp <ArrowRight />
                </Link>
              </Button>
            )
          )}
        </div>
      )}

      {sectionDone(topic.id, section.id) && (
        <section className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4" aria-labelledby="say">
          <h2 id="say" className="text-sm font-semibold">
            Cuối cùng: đọc to cả câu trả lời 2–3 lần, rồi thử nói lại theo dàn ý mà không nhìn
          </h2>
          <p className="leading-relaxed" lang="en">
            {section.lines.map((l, i) => (
              <span key={i}>
                <Highlight text={l.en[0]!} words={l.emo} />{' '}
              </span>
            ))}
          </p>
          {section.lines.some((l) => l.emo?.length) && <p className="text-xs text-muted-foreground">Từ tô vàng: tính từ cảm xúc — nhớ đưa cảm nhận cá nhân vào bài nói.</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => speech.play('full', full, speech.defaultRate)}>
              <Volume2 /> Nghe cả câu trả lời
            </Button>
            <Button asChild size="sm">
              <Link to={`/speaking/${topic.id}/thuoc/${section.part === 2 ? 'p2' : section.id}`}>
                <EyeOff /> Học thuộc (chữ biến mất dần)
              </Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * A review of a learned answer (1, 3, 7, 14 days after): order the outline again, then listen and type the
 * sentences that were wrong before (all of them if none was wrong). Sentences right now leave the mistake list.
 */
function Review({ topic, section }: { topic: SpeakTopic; section: SpeakSection }) {
  const key = `${topic.id}:${section.id}`;
  const before = wrongLines(key);
  const idx = before.length ? before : section.lines.map((_, i) => i);
  const [step, setStep] = useState<'think' | 'listen' | 'done'>('think');
  const due = nextReview(key);
  const today = todayKey();
  const finishListen = (score: number, _total: number, wrong: number[]) => {
    const wrongReal = wrong.map((w) => idx[w]!);
    clearWrong(key, idx.filter((i) => !wrongReal.includes(i)));
    if (due && due <= today) markReviewed(key, today);
    const got = award(`speak-review:${key}:${stageOf(key)}`, { sentences: score * 5, done: 10, perfect: 0, streak: 0, total: stepPoints(score) });
    if (got) toast.success(`+${got} điểm ôn tập`);
    setStep('done');
  };
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/speaking/${topic.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> {topic.title}
      </Link>
      <header>
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <CalendarClock className="size-3.5" aria-hidden /> Ôn lại · lần {Math.min(stageOf(key) + 1, INTERVALS.length)}/{INTERVALS.length} · {METHODS[section.method].name}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight" lang="en">
          {section.question}
        </h1>
        <p className="text-sm text-muted-foreground">{section.questionVi}</p>
      </header>
      {step === 'think' && <OutlineOrder section={{ ...section, key: `${key}:review` }} onDone={() => setStep('listen')} />}
      {step === 'think' && (
        <p className="text-xs text-muted-foreground">Xếp xong dàn ý sẽ sang phần nghe và gõ lại {before.length ? `${before.length} câu từng sai` : 'cả câu trả lời'}.</p>
      )}
      {step === 'listen' && <SpeakRunner lines={idx.map((i) => section.lines[i]!)} mode="listen" onFinish={finishListen} />}
      {step === 'done' && (
        <section className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4">
          <p className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="size-5 text-success" aria-hidden /> Đã ôn xong{nextReview(key) ? ` · lần ôn tiếp: ${nextReview(key)!.slice(8, 10)}/${nextReview(key)!.slice(5, 7)}` : ' · đã thuộc câu trả lời này'}
          </p>
          <p className="text-sm">Đọc to cả câu trả lời một lần nữa:</p>
          <p className="leading-relaxed" lang="en">
            {section.lines.map((l) => l.en[0]).join(' ')}
          </p>
        </section>
      )}
    </div>
  );
}

/** "Ôn cả chủ đề": every question with its outline hidden; say the whole answer, then check against the model. */
function TopicReview({ topic }: { topic: SpeakTopic }) {
  const speech = useSpeech('en');
  const [open, setOpen] = useState<Record<string, 'outline' | 'answer' | undefined>>({});
  const [said, setSaid] = useState<string[]>([]);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/speaking/${topic.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> {topic.title}
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Ôn cả chủ đề</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Với từng câu hỏi: tự nói câu trả lời thành tiếng (nhớ phương pháp tư duy). Bí thì mở dàn ý; nói xong mở câu trả lời mẫu để so. Đánh dấu những câu đã nói trôi chảy.
        </p>
        <p className="mt-1 text-sm font-medium tabular-nums">
          Đã nói được {said.length}/{topic.sections.length}
        </p>
      </header>
      <ol className="space-y-3">
        {topic.sections.map((s, n) => {
          const k = s.id;
          return (
            <li key={k} className="space-y-2 rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">
                {n + 1}. Part {s.part} · {METHODS[s.method].name}
              </p>
              <p className="font-medium" lang="en">
                {s.question}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setOpen((o) => ({ ...o, [k]: o[k] === 'outline' ? undefined : 'outline' }))}>
                  <Brain /> Dàn ý
                </Button>
                <Button size="sm" variant="outline" onClick={() => setOpen((o) => ({ ...o, [k]: o[k] === 'answer' ? undefined : 'answer' }))}>
                  <Eye /> Câu trả lời mẫu
                </Button>
                <Button size="sm" variant="ghost" onClick={() => speech.play(k, s.lines.map((l) => l.en[0]).join(' '), speech.defaultRate)}>
                  <Volume2 /> Nghe
                </Button>
                <Button size="sm" variant={said.includes(k) ? 'default' : 'ghost'} onClick={() => setSaid((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} aria-pressed={said.includes(k)}>
                  <CheckCircle2 /> Đã nói được
                </Button>
              </div>
              {open[k] === 'outline' && (
                <ol className="list-decimal space-y-0.5 pl-5 text-sm text-muted-foreground">
                  {s.outline.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ol>
              )}
              {open[k] === 'answer' && (
                <p className="text-sm leading-relaxed" lang="en">
                  {s.lines.map((l) => l.en[0]).join(' ')}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** /speaking/:topicId/thuoc/:unitId — learn one answer (or the whole Part 2) by heart, the text disappearing round by round. */
function MemorizePage({ topic, unitId }: { topic: SpeakTopic; unitId: string }) {
  const unit = unitById(topic.id, unitId)!;
  const units = unitsOf(topic);
  const next = units[units.findIndex((u) => u.id === unitId) + 1];
  const [done, setDone] = useState(false);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/speaking/${topic.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> {topic.title}
      </Link>
      <header>
        <p className="text-xs font-medium text-muted-foreground">Học thuộc · Part {unit.part}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight" lang="en">
          {unit.id === 'p2' ? topic.cue : unit.title}
        </h1>
      </header>
      <Memorize unit={unit} onDone={() => setDone(true)} />
      {done && next && (
        <Button asChild autoFocus>
          <Link to={`/speaking/${topic.id}/thuoc/${next.id}`}>
            Học thuộc câu tiếp <ArrowRight />
          </Link>
        </Button>
      )}
    </div>
  );
}
