import { ArrowLeft, ArrowRight, CheckCircle2, Dumbbell, Quote } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { ExamRunner, type KeyedLine } from '@/features/exam/ExamRunner';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { PHRASE_GROUPS, phraseById, phraseGroup, phraseKey, stillWrong, type Phrase, type PhraseGroup } from '@/lib/exam';
import { cn } from '@/lib/utils';

const SKILL: Record<PhraseGroup['skill'], string> = { writing: 'Writing', speaking: 'Speaking', both: 'Writing + Speaking', emotion: 'Cảm xúc · Speaking' };

export const phraseLine = (p: Phrase): KeyedLine => ({ key: phraseKey(p.id), role: `Dùng: ${p.en}${p.instead ? ` (thay cho “${p.instead}”)` : ''}`, vi: p.ex.vi, en: p.ex.en });
const wrongPhrases = () => stillWrong('p:').flatMap((k) => (phraseById(k.slice(2)) ? [phraseById(k.slice(2))!] : []));

/** /cum-tu — the phrase list for Writing & Speaking · /cum-tu/luyen/:groupId — practise one group (or "sai": the wrong ones). */
export default function PhrasesPage() {
  const { groupId } = useParams();
  if (groupId) return <Practice groupId={groupId} />;
  const wrong = wrongPhrases();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Cụm từ Writing & Speaking"
        description="Các cụm từ để so sánh, nêu xu hướng, nêu quan điểm, phản biện, kể chuyện và nói cảm xúc. Mỗi cụm có câu ví dụ để luyện dịch Việt → Anh."
        actions={
          wrong.length > 0 && (
            <Button asChild>
              <Link to="/cum-tu/luyen/sai">
                <Dumbbell /> Luyện {wrong.length} cụm còn sai
              </Link>
            </Button>
          )
        }
      />
      {PHRASE_GROUPS.map((g) => (
        <section key={g.id} className="space-y-2" aria-labelledby={`g-${g.id}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`g-${g.id}`} className="flex items-center gap-2 text-sm font-semibold">
              <Quote className="size-4 text-muted-foreground" aria-hidden /> {g.name}
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">{SKILL[g.skill]}</span>
            </h2>
            <Button asChild size="sm" variant="outline">
              <Link to={`/cum-tu/luyen/${g.id}`}>
                Luyện dịch <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Cụm từ</th>
                  <th className="px-3 py-2 text-left font-medium">Nghĩa</th>
                  <th className="px-3 py-2 text-left font-medium">Ví dụ</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {g.items.map((p) => (
                  <tr key={p.id} className={cn(stillWrong(phraseKey(p.id)).length > 0 && 'bg-rose-50/60 dark:bg-rose-500/5')}>
                    <td className="px-3 py-2 align-top font-medium" lang="en">
                      {p.en}
                      {p.instead && <span className="block text-xs font-normal text-muted-foreground">thay cho “{p.instead}”</span>}
                    </td>
                    <td className="px-3 py-2 align-top">{p.vi}</td>
                    <td className="px-3 py-2 align-top">
                      <span className="block" lang="en">
                        {p.ex.en[0]}
                      </span>
                      <span className="block text-xs text-muted-foreground">{p.ex.vi}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

function Practice({ groupId }: { groupId: string }) {
  const g = groupId === 'sai' ? undefined : phraseGroup(groupId);
  const lines = useMemo(() => (g ? g.items : wrongPhrases()).map(phraseLine), [g]);
  const [done, setDone] = useState<{ score: number; total: number } | null>(null);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/cum-tu" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Cụm từ Writing & Speaking
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{g ? g.name : 'Các cụm còn sai'}</h1>
      {lines.length ? (
        <ExamRunner lines={lines} hint="request" onFinish={(score, total) => setDone({ score, total })} />
      ) : (
        <p className="text-sm text-muted-foreground">Không còn cụm nào sai.</p>
      )}
      {done && (
        <p className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden /> Đúng ngay {done.score}/{done.total}. Cụm sai đã được lưu để luyện lại.
        </p>
      )}
    </div>
  );
}

/** /cum-tu/hom-nay/:date — the exam sprint's phrase task: today's group + the phrases still wrong. */
export function PhrasesDayPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="exam-phrases" title="Cụm từ hôm nay" intro={<>Một nhóm cụm từ mới và các cụm bạn còn sai. Dịch câu ví dụ, dùng đúng cụm được gợi ý.</>} empty="Không có bài cụm từ vào ngày này.">
      {({ task, save }) => <DayRun groupId={task.exam!.phrases!} onDone={(s, t) => save(s, t, undefined, true)} />}
    </PracticeShell>
  );
}

function DayRun({ groupId, onDone }: { groupId: string; onDone: (score: number, total: number) => void }) {
  const lines = useMemo(() => {
    const g = phraseGroup(groupId)!;
    const own = new Set(g.items.map((p) => p.id));
    return [...g.items, ...wrongPhrases().filter((p) => !own.has(p.id)).slice(0, 10)].map(phraseLine);
  }, [groupId]);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Nhóm hôm nay: <b className="text-foreground">{phraseGroup(groupId)!.name}</b> · {lines.length} câu (gồm cả cụm còn sai)
      </p>
      <ExamRunner lines={lines} hint="request" onFinish={onDone} />
    </div>
  );
}
