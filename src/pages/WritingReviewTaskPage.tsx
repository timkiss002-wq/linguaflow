import { ArrowLeft, Check, PenLine, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { setDone, useDone } from '@/features/exam1912/done';
import { useSaveSubmission } from '@/features/writing/api';
import { GuidedRunner, type RunnerItem } from '@/features/writing/guided/GuidedRunner';
import { TaskChart } from '@/features/writing/guided/TaskChart';
import { writeSession, type GuidedSession } from '@/features/writing/guided/session';
import { toUserMessage } from '@/lib/errors';
import { COMMON_MISTAKES, examPrompt, examTask, examType, type ExamTask } from '@/lib/exam1912';
import { analyze } from '@/lib/writing/analyze';
import { TASK_RULES, assembleEssay, checkFrame, countWords, modelEssay, slotOf, templateParts, type GuidedPrompt, type GuidedType } from '@/lib/writing/guided';
import { cn } from '@/lib/utils';

/** /on-writing/:taskId — one step of an essay of the Writing review. */
export default function WritingReviewTaskPage() {
  const { taskId = '' } = useParams();
  const task = examTask(taskId);
  if (!task) return <EmptyState icon={PenLine} title="Không tìm thấy bài này" action={<BackButton />} />;
  return (
    <>
      <PageHeader
        title={'prompt' in task ? `${examPrompt(task.prompt).title}: ${task.title.toLowerCase()}` : task.title}
        description={
          <Link to="/on-writing" className="inline-flex items-center gap-1 hover:underline">
            <ArrowLeft className="size-3.5" aria-hidden /> Ôn Writing
          </Link>
        }
      />
      <Body key={task.id} task={task} />
    </>
  );
}

const BackButton = () => (
  <Button asChild variant="outline">
    <Link to="/on-writing">Về Ôn Writing</Link>
  </Button>
);

function Body({ task }: { task: ExamTask }) {
  if (task.kind === 'check') return <Checklist task={task} />;
  if (task.kind === 'write') return <Write taskId={task.id} prompt={examPrompt(task.prompt)} limit={task.limit} outline={task.outline} />;
  if (task.kind === 'frame') return <Sentences taskId={task.id} type={examType(task.type)} />;
  const prompt = examPrompt(task.prompt);
  return <Sentences taskId={task.id} type={examType(prompt.type)} prompt={prompt} level={task.level} />;
}

function Checklist({ task }: { task: Extract<ExamTask, { kind: 'check' }> }) {
  const done = useDone().has(task.id);
  const [ticked, setTicked] = useState<number[]>([]);
  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        {task.items.map((item, i) => (
          <label key={item} className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={done || ticked.includes(i)} disabled={done} onChange={(e) => setTicked((t) => (e.target.checked ? [...t, i] : t.filter((x) => x !== i)))} />
            {item}
          </label>
        ))}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button onClick={() => setDone(task.id, !done)} disabled={!done && ticked.length < task.items.length}>
            {done ? 'Bỏ đánh dấu' : 'Đánh dấu đã xong'}
          </Button>
          <BackButton />
        </div>
      </CardContent>
    </Card>
  );
}

/** Frame drill (no prompt) or sentence-by-sentence translation. */
function Sentences({ taskId, type, prompt, level = 0 }: { taskId: string; type: GuidedType; prompt?: GuidedPrompt; level?: 0 | 1 | 2 }) {
  const storageKey = `exam1912:${taskId}`;
  const [finished, setFinished] = useState<GuidedSession | null>(null);
  const [run, setRun] = useState(0);
  const items: RunnerItem[] = prompt ? prompt.sentences.map((s) => ({ slot: slotOf(type, s.slot)!, sentence: s })) : type.frame.map((slot) => ({ slot }));

  if (finished) {
    const ok = items.filter((it) => finished.results[it.slot.id]?.frameOk).length;
    const essay = assembleEssay(items.map((it) => ({ p: it.slot.p, text: finished.answers[it.slot.id] ?? '' })));
    return (
      <Card data-testid="exam-finish">
        <CardContent className="space-y-3 pt-5">
          <p className="font-medium">
            Xong. {ok}/{items.length} câu đúng khung.
          </p>
          {prompt && <Essay title="Bài mẫu để so" text={modelEssay(prompt, '6.5')} />}
          {prompt && <Essay title="Bài của bạn" text={essay} />}
          <div className="flex flex-wrap gap-2">
            <BackButton />
            <Button
              variant="ghost"
              onClick={() => {
                writeSession(storageKey, null);
                setFinished(null);
                setRun((r) => r + 1);
              }}
            >
              Làm lại
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {prompt && (
        <Card className="mb-4">
          <CardContent className="space-y-1 pt-5">
            <p className="font-medium" lang="en">
              {prompt.prompt}
            </p>
            <p className="text-sm text-muted-foreground">{prompt.prompt_vi}</p>
          </CardContent>
        </Card>
      )}
      <GuidedRunner
        key={run}
        single
        type={type}
        storageKey={storageKey}
        items={items}
        band="6.5"
        level={level}
        aside={
          prompt?.chart && (
            <Card>
              <CardContent className="pt-4">
                <TaskChart chart={prompt.chart} compact />
              </CardContent>
            </Card>
          )
        }
        onFinish={(s) => {
          setDone(taskId);
          setFinished(s);
        }}
      />
    </>
  );
}

interface Draft {
  body: string;
  /** seconds spent writing */
  seconds: number;
  submitted: boolean;
}

const EMPTY: Draft = { body: '', seconds: 0, submitted: false };

function readDraft(key: string): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null;
    return d && typeof d.body === 'string' ? d : EMPTY;
  } catch {
    return EMPTY;
  }
}

const clock = (s: number) => `${s < 0 ? '+' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;

/** The whole essay, against the clock. The draft survives a reload; on submit it is also saved to the Writing history. */
function Write({ taskId, prompt, limit, outline }: { taskId: string; prompt: GuidedPrompt; limit: number; outline: boolean }) {
  const type = examType(prompt.type);
  const key = `exam1912:${taskId}:draft`;
  const [draft, setDraft] = useState<Draft>(() => readDraft(key));
  const [busy, setBusy] = useState(false);
  const save = useSaveSubmission();
  const words = countWords(draft.body);
  const minWords = TASK_RULES[type.task].words;
  const running = !draft.submitted && draft.body.length > 0;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') setDraft((d) => ({ ...d, seconds: d.seconds + 1 }));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      /* private mode */
    }
  }, [draft, key]);

  const submit = async () => {
    setBusy(true);
    try {
      const metrics = analyze(draft.body, { language: 'en', kind: 'essay', minLength: minWords, targets: [], seconds: draft.seconds });
      // The task id is not in writing_tasks; the save then stores the essay without one.
      await save.mutateAsync({ language: 'en', taskId: prompt.task, title: `Ôn Writing — ${prompt.title}`, prompt: prompt.prompt, targets: [], body: draft.body.trim(), metrics, seconds: draft.seconds });
    } catch (e) {
      toast.error(`Chưa lưu được lên máy chủ (bài vẫn còn trên máy này). ${toUserMessage(e)}`);
    } finally {
      setDraft((d) => ({ ...d, submitted: true }));
      setDone(taskId);
      setBusy(false);
    }
  };

  const found = type.frame.filter((s) => checkFrame(draft.body, s).every((f) => f.found)).length;
  const left = limit * 60 - draft.seconds;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 pt-5">
          <p className="font-medium" lang="en">
            {prompt.prompt}
          </p>
          <p className="text-sm text-muted-foreground">{prompt.prompt_vi}</p>
          {prompt.chart && <TaskChart chart={prompt.chart} compact />}
          {outline && !draft.submitted && (
            <details>
              <summary className="cursor-pointer text-sm font-medium">Xem dàn ý và khung</summary>
              <ul className="mt-2 list-disc pl-5 text-sm">
                {prompt.ideas_vi.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
              {[1, 2, 3, 4].map((p) => (
                <p key={p} className="mt-2 font-mono text-[12px] leading-relaxed" lang="en">
                  {type.frame
                    .filter((s) => s.p === p)
                    .map((s) => (
                      <span key={s.id} className="mr-1">
                        {templateParts(s).map((x, i) => (x.fixed ? <strong key={i}>{x.text}</strong> : <span key={i}>{x.text}</span>))}
                      </span>
                    ))}
                </p>
              ))}
            </details>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-wrap justify-between gap-2 text-sm tabular-nums">
            <span className={cn(words >= minWords && 'text-success')}>
              {words}/{minWords} từ
            </span>
            <span className={cn(left < 0 && 'text-destructive')}>
              {draft.body ? (left < 0 ? 'Quá giờ ' : 'Còn ') : 'Đồng hồ chạy khi bạn bắt đầu gõ: '}
              {clock(left)}
            </span>
          </div>
          <label htmlFor="exam-essay" className="sr-only">
            Bài viết
          </label>
          <textarea
            id="exam-essay"
            value={draft.body}
            readOnly={draft.submitted}
            onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
            rows={16}
            lang="en"
            spellCheck={false}
            placeholder="Để một dòng trống giữa các đoạn."
            className="w-full rounded-md border bg-card p-3 text-[16px] leading-relaxed shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="flex flex-wrap gap-2">
            {draft.submitted ? (
              <>
                <Button onClick={() => setDraft((d) => ({ ...d, submitted: false }))}>Sửa bài</Button>
                <Button variant="ghost" onClick={() => setDraft(EMPTY)}>
                  Viết lại từ đầu
                </Button>
              </>
            ) : (
              <Button onClick={submit} disabled={busy || words < 20}>
                <Save className="size-4" /> {busy ? 'Đang lưu…' : 'Nộp bài'}
              </Button>
            )}
            <BackButton />
          </div>
        </CardContent>
      </Card>

      {draft.submitted && (
        <Card data-testid="review">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Tự chữa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              {words} từ · {found}/{type.frame.length} câu khung đã xuất hiện.
            </p>
            <ul className="space-y-1">
              {type.frame.map((s) => {
                const ok = checkFrame(draft.body, s).every((f) => f.found);
                return (
                  <li key={s.id} className="flex items-start gap-1.5">
                    {ok ? <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label="Có" /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Thiếu" />}
                    <span lang="en">{s.t}</span>
                  </li>
                );
              })}
            </ul>
            <ol className="list-decimal space-y-1 pl-5">
              {COMMON_MISTAKES.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
            <Essay title="Bài mẫu để so" text={modelEssay(prompt, '6.5')} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Essay({ title, text }: { title: string; text: string }) {
  return (
    <div className="space-y-2 rounded-md bg-muted/50 p-3 text-sm leading-relaxed">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title} · {countWords(text)} từ
      </p>
      {text.split('\n\n').map((p, i) => (
        <p key={i} lang="en">
          {p}
        </p>
      ))}
    </div>
  );
}
