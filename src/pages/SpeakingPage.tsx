import { ArrowLeft, ArrowRight, Brain, CheckCircle2, Circle, Mic, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { useSpeech } from '@/features/audio/useSpeech';
import { OutlineOrder } from '@/features/speaking/OutlineOrder';
import { SpeakRunner } from '@/features/speaking/SpeakRunner';
import { METHODS, STEPS, TOPICS, progressOf, saveStep, sectionDone, stepPoints, topicById, topicProgress, type SpeakSection, type SpeakTopic, type Step } from '@/lib/speaking';
import { cn } from '@/lib/utils';
import { award } from '@/lib/writing-daily';

/** /speaking — topics · /speaking/:topicId — cue card and questions · /speaking/:topicId/:sectionId — the 3 steps of one answer. */
export default function SpeakingPage() {
  const { topicId, sectionId } = useParams();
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
  const section = sectionId ? topic.sections.find((s) => s.id === sectionId) : undefined;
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
            .filter(([k]) => k !== 'cue')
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
  const parts = [2, 3] as const;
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
      {parts.map((part) => (
        <section key={part} className="space-y-2" aria-labelledby={`part-${part}`}>
          <h2 id={`part-${part}`} className="text-sm font-semibold">
            {part === 2 ? 'Part 2 · câu trả lời mẫu chia theo gợi ý' : 'Part 3 · mỗi câu hỏi một phương pháp tư duy'}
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
  const speech = useSpeech('en');
  const pr = progressOf(topic.id, section.id);
  const idx = topic.sections.indexOf(section);
  const nextSection = topic.sections[idx + 1];
  const full = section.lines.map((l) => l.en[0]).join(' ');

  const finish = (s: Step) => (score: number, total: number) => {
    saveStep(topic.id, section.id, s, score, total);
    const got = award(`speak:${topic.id}:${section.id}:${s}`, { sentences: score * 5, done: 10, perfect: 0, streak: 0, total: stepPoints(score) });
    if (got) toast.success(`+${got} điểm`, { description: `${score}/${total} đúng ngay lần đầu` });
    setRound((n) => n + 1);
  };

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

      <div key={`${step}:${round}`}>
        {step === 'think' && <OutlineOrder section={{ ...section, key: `${topic.id}:${section.id}` }} onDone={finish('think')} />}
        {step === 'listen' && <SpeakRunner lines={section.lines} mode="listen" onFinish={finish('listen')} />}
        {step === 'translate' && <SpeakRunner lines={section.lines} mode="translate" onFinish={finish('translate')} />}
      </div>

      {pr[step] && (
        <div className="flex flex-wrap justify-end gap-2">
          {STEPS.findIndex((s) => s.id === step) < STEPS.length - 1 ? (
            <Button onClick={() => setStep(STEPS[STEPS.findIndex((s) => s.id === step) + 1]!.id)}>
              Sang bước tiếp <ArrowRight />
            </Button>
          ) : (
            nextSection && (
              <Button asChild>
                <Link to={`/speaking/${topic.id}/${nextSection.id}`}>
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
            {full}
          </p>
          <Button size="sm" variant="outline" onClick={() => speech.play('full', full, speech.defaultRate)}>
            <Volume2 /> Nghe cả câu trả lời
          </Button>
        </section>
      )}
    </div>
  );
}
