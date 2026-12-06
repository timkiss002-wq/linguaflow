import { ChevronDown, Lightbulb } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { SpeakRunner } from '@/features/speaking/SpeakRunner';
import { asLine, drillsFor, recordTips, TIPS, tipById, type WritingTip } from '@/lib/exam/tips';
import { cn } from '@/lib/utils';

const INTRO = (
  <>
    7 mẹo Writing cho bài kiểm tra 19/12, mỗi ngày 9 câu mới (xen kẽ các mẹo) cộng tối đa 3 câu sai hôm trước. Viết lại câu theo yêu cầu hoặc dịch câu mẫu; bấm để xem chữ cái đầu khi bí. Sai thì
    gõ lại câu đúng mới qua.
  </>
);

/** /on-thi/meo-writing/:date — the day's Writing-tip drills. */
export default function ExamTipsPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="exam-tips" title="Ôn thi · 7 mẹo Writing" intro={INTRO} empty="Bài này có từ 07/12 đến 18/12.">
      {({ save }) => <Run date={date} save={save} />}
    </PracticeShell>
  );
}

function Run({ date, save }: { date: string; save: (score: number, total: number) => void }) {
  const drills = useMemo(() => drillsFor(date), [date]);
  const [round, setRound] = useState(0);
  const today = [...new Set(drills.map((d) => d.tip))].map((id) => tipById(id)!).filter(Boolean);
  return (
    <div className="space-y-5">
      <TipCards tips={today} />
      <SpeakRunner
        key={round}
        lines={drills.map(asLine)}
        mode="translate"
        hint="request"
        onFinish={(score, total, wrong) => {
          recordTips(
            drills.map((d) => d.id),
            wrong.map((i) => drills[i]!.id),
            date,
          );
          save(score, total);
        }}
      />
      <button type="button" className="text-sm text-muted-foreground underline" onClick={() => setRound((r) => r + 1)}>
        Làm lại từ đầu
      </button>
    </div>
  );
}

function TipCards({ tips }: { tips: WritingTip[] }) {
  const [all, setAll] = useState(false);
  const list = all ? TIPS : tips;
  return (
    <section className="space-y-2" aria-labelledby="tips">
      <div className="flex items-center justify-between">
        <h2 id="tips" className="flex items-center gap-1.5 text-sm font-semibold">
          <Lightbulb className="size-4" aria-hidden /> {all ? 'Cả 7 mẹo' : 'Mẹo trong bài hôm nay'}
        </h2>
        <button type="button" onClick={() => setAll((a) => !a)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          {all ? 'Chỉ mẹo hôm nay' : 'Xem cả 7 mẹo'} <ChevronDown className={cn('size-3.5 transition-transform', all && 'rotate-180')} aria-hidden />
        </button>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {list.map((t) => (
          <li key={t.id} className="space-y-1 rounded-xl border bg-card p-3 text-sm">
            <p className="font-semibold">{t.name}</p>
            <p>{t.rule}</p>
            <p className="text-xs text-muted-foreground">
              <b>Lưu ý:</b> {t.note}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
