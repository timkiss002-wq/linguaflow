import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { QuestionCard } from '@/features/csca/Question';
import { useSaveCsca } from '@/features/csca/store';
import { subjectBySlug, testQuestions, type SubjectContent } from '@/lib/csca/content';
import { testKey, withAnswers, withPart } from '@/lib/csca/progress';
import { cn } from '@/lib/utils';

/** A test under way is kept in this browser, so closing the page by accident does not lose it. */
interface Draft {
  start: number;
  picked: Record<string, number>;
}
const draftKey = (s: SubjectContent) => `csca:draft:${s.id}`;
function readDraft(s: SubjectContent): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(s)) ?? 'null') as Draft | null;
    return d && typeof d.start === 'number' && d.start + s.test.minutes * 60_000 > Date.now() ? { start: d.start, picked: d.picked ?? {} } : null;
  } catch {
    return null;
  }
}
function writeDraft(s: SubjectContent, d: Draft | null) {
  try {
    if (d) localStorage.setItem(draftKey(s), JSON.stringify(d));
    else localStorage.removeItem(draftKey(s));
  } catch {
    /* private mode: this visit only */
  }
}

/** /zh/csca/:subject/de-thi — the long test against the clock; nothing is marked until it is handed in. */
export default function CscaTestPage() {
  const s = subjectBySlug(useParams().subject);
  if (!s) return <Navigate to="/zh/csca/tieng-trung" replace />;
  return <Test key={s.id} s={s} />;
}

function Test({ s }: { s: SubjectContent }) {
  const [old] = useState(() => readDraft(s));
  const [draft, setDraft] = useState<Draft | null>(old);
  const [result, setResult] = useState<Record<string, number> | null>(null);
  const save = useSaveCsca();
  const all = testQuestions(s);
  if (result)
    return (
      <Result
        s={s}
        picked={result}
        onAgain={() => {
          setResult(null);
          setDraft(null);
        }}
      />
    );
  if (!draft)
    return (
      <Card className="mx-auto max-w-xl space-y-4 rounded-2xl p-6 text-center">
        <Clock className="mx-auto size-9 text-primary" aria-hidden />
        <h1 className="text-xl font-bold">{s.test.name} · {s.name}</h1>
        <p className="text-muted-foreground">
          {all.length} câu, {s.test.minutes} phút. {s.test.note} Không có chú thích từ khó; nộp bài mới biết đúng sai. Hết giờ bài tự nộp.
        </p>
        <Button
          size="lg"
          autoFocus
          onClick={() => {
            const d = { start: Date.now(), picked: {} };
            writeDraft(s, d);
            setDraft(d);
          }}
        >
          Bắt đầu tính giờ
        </Button>
      </Card>
    );
  const hand = (picked: Record<string, number>) => {
    const at = new Date().toISOString();
    const first = Object.fromEntries(all.map((q) => [q.id, picked[q.id] === q.a]));
    const score = Object.values(first).filter(Boolean).length;
    save((p) => withAnswers(withPart(p, testKey(s.id), { score, total: all.length, at }), first, at));
    writeDraft(s, null);
    setResult(picked);
    window.scrollTo?.({ top: 0 });
  };
  return <Paper s={s} draft={draft} onHand={hand} />;
}

function Paper({ s, draft, onHand }: { s: SubjectContent; draft: Draft; onHand: (picked: Record<string, number>) => void }) {
  const all = testQuestions(s);
  const [picked, setPicked] = useState(draft.picked);
  const [pos, setPos] = useState(() => Math.max(0, all.findIndex((q) => draft.picked[q.id] === undefined)));
  const [sure, setSure] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const handed = useRef(false);
  const q = all[pos]!;
  const section = s.test.sections.find((x) => x.questions.includes(q))!;
  const left = Math.max(0, Math.ceil((draft.start + s.test.minutes * 60_000 - now) / 1000));
  const open = all.filter((x) => picked[x.id] === undefined).length;
  const pick = (k: number) => {
    const all2 = { ...picked, [q.id]: k };
    setPicked(all2);
    writeDraft(s, { ...draft, picked: all2 });
  };
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left > 0 || handed.current) return;
    handed.current = true;
    onHand(picked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = '1234'.includes(e.key) ? Number(e.key) - 1 : 'abcd'.indexOf(e.key.toLowerCase());
      if (k >= 0 && k < 4) pick(k);
      else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement))) setPos(Math.min(all.length - 1, pos + 1));
      else if (e.key === 'ArrowLeft') setPos(Math.max(0, pos - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="mx-auto max-w-4xl space-y-4" data-testid="csca-test">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          {s.test.name}{' '}
          <span className="font-normal text-muted-foreground">
            · {s.test.sections.length > 1 && section.title} <span lang="zh">{section.zh}</span>
          </span>
        </p>
        <p className={cn('flex items-center gap-1.5 font-bold tabular-nums', left < 300 && 'text-destructive')} aria-label="Thời gian còn lại">
          <Clock className="size-4" aria-hidden /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </p>
      </div>
      <Card className="space-y-5 rounded-2xl p-5 sm:p-6">
        <QuestionCard key={q.id} q={q} picked={picked[q.id]} onPick={pick} reveal={false} gloss={false} />
        <div className="flex justify-between gap-2">
          <Button variant="ghost" disabled={!pos} onClick={() => setPos(pos - 1)}>
            <ArrowLeft /> Câu trước
          </Button>
          <Button variant="outline" disabled={pos === all.length - 1} onClick={() => setPos(pos + 1)}>
            Câu sau <ArrowRight />
          </Button>
        </div>
      </Card>
      <Card className="space-y-4 rounded-2xl p-4">
        <nav className="flex flex-wrap gap-1.5" aria-label="Các câu">
          {all.map((x, i) => (
            <button key={x.id} type="button" onClick={() => setPos(i)} aria-current={i === pos ? 'true' : undefined} aria-label={`Câu ${x.n}${picked[x.id] === undefined ? ', chưa trả lời' : ''}`} className={cn('size-9 rounded-md border text-sm tabular-nums', picked[x.id] !== undefined ? 'bg-accent font-semibold text-accent-foreground' : 'bg-card', i === pos && 'ring-2 ring-primary')}>
              {x.n}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {sure && open > 0 && <p className="text-sm text-destructive">Còn {open} câu trống. Bấm lần nữa để nộp.</p>}
          <Button variant={open ? 'outline' : 'default'} onClick={() => (open && !sure ? setSure(true) : onHand(picked))}>
            Nộp bài{open > 0 && ` (còn ${open} câu trống)`}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Result({ s, picked, onAgain }: { s: SubjectContent; picked: Record<string, number>; onAgain: () => void }) {
  const [onlyWrong, setOnlyWrong] = useState(true);
  const all = testQuestions(s);
  const right = (list: typeof all) => list.filter((q) => picked[q.id] === q.a).length;
  const score = right(all);
  return (
    <div className="mx-auto max-w-4xl space-y-5" data-testid="csca-result">
      <Card className="space-y-3 rounded-2xl p-6 text-center">
        <p className="text-4xl font-bold tabular-nums">{Math.round((score / all.length) * 100)} điểm</p>
        <p className="text-muted-foreground">
          Đúng {score}/{all.length} câu, quy về thang 100. Câu sai và câu trống đã vào Ôn từ CSCA để làm lại.
        </p>
        {s.test.sections.length > 1 && (
          <ul className="flex flex-wrap justify-center gap-2 text-sm">
            {s.test.sections.map((x) => (
              <li key={x.title} className="rounded-lg bg-muted px-2.5 py-1">{x.title}: <b>{right(x.questions)}/{x.questions.length}</b></li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild variant="outline"><Link to={`/zh/csca/${s.slug}`}>Về các chặng</Link></Button>
          <Button onClick={onAgain}>Làm lại đề</Button>
        </div>
      </Card>
      <Button variant="outline" size="sm" aria-pressed={onlyWrong} onClick={() => setOnlyWrong((w) => !w)}>
        {onlyWrong ? 'Xem cả câu đúng' : 'Chỉ xem câu sai'}
      </Button>
      {all.filter((q) => !onlyWrong || picked[q.id] !== q.a).map((q) => (
        <Card key={q.id} className="rounded-2xl p-5">
          <QuestionCard q={q} picked={picked[q.id]} reveal />
        </Card>
      ))}
    </div>
  );
}
