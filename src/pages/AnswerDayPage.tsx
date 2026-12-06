import { ArrowRight, CheckCircle2, RotateCcw, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useSpeech } from '@/features/audio/useSpeech';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { SpeakRunner } from '@/features/speaking/SpeakRunner';
import { recordAnswer, setFor, type DailyAnswer } from '@/lib/answers';

const INTRO = (
  <>
    Mỗi đoạn là một câu trả lời IELTS đời thường. Dịch từng câu tiếng Việt sang tiếng Anh, có gợi ý chữ cái đầu của mỗi từ (bấm để xem thêm độ dài từ). Sai thì gõ lại câu đúng
    mới qua câu tiếp. Xong mỗi đoạn, đọc to cả đoạn một lần. Đoạn có câu sai sẽ quay lại vào các ngày sau.
  </>
);

/** /dich-tra-loi/:date — the day's Speaking answers, translated sentence by sentence from Vietnamese. */
export default function AnswerDayPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="answer-daily" title="Dịch câu trả lời Speaking" intro={INTRO} empty="Bài này có vào các ngày học trước kỳ thi.">
      {({ save }) => <Run date={date} save={save} />}
    </PracticeShell>
  );
}

function Run({ date, save }: { date: string; save: (score: number, total: number) => void }) {
  const answers = useMemo(() => setFor(date), [date]);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const speech = useSpeech('en');
  const total = answers.reduce((n, a) => n + a.lines.length, 0);
  const a = answers[i];

  if (!a) return null;
  const finished = i === answers.length - 1 && done;

  const restart = () => {
    setI(0);
    setDone(false);
    setScore(0);
    setRound((r) => r + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2" aria-label="Các đoạn">
        {answers.map((x, k) => (
          <span key={x.id} className={`h-1.5 flex-1 rounded-full ${k < i || (k === i && done) ? 'bg-primary' : 'bg-muted'}`} />
        ))}
        <span className="text-xs tabular-nums text-muted-foreground">
          Đoạn {i + 1}/{answers.length}
        </span>
      </div>

      <header className="rounded-xl border bg-card p-4">
        <p className="text-lg font-semibold" lang="en">
          {a.q}
        </p>
        <p className="text-sm text-muted-foreground">{a.qVi}</p>
      </header>

      {!done && (
        <SpeakRunner
          key={`${round}:${a.id}`}
          lines={a.lines}
          mode="translate"
          hint="initials"
          onFinish={(s, _t, wrong) => {
            recordAnswer(a.id, wrong.length, date);
            setScore((n) => n + s);
            setDone(true);
            if (i === answers.length - 1) save(score + s, total);
          }}
        />
      )}

      {done && (
        <Whole answer={a} onListen={() => speech.play(a.id, a.lines.map((l) => l.en[0]).join(' '), speech.defaultRate)} />
      )}

      {done && (
        <div className="flex flex-wrap justify-end gap-2">
          {finished ? (
            <>
              <p className="mr-auto flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="size-5 text-success" aria-hidden /> Xong {answers.length} đoạn · đúng ngay lần đầu {score}/{total} câu
              </p>
              <Button variant="outline" onClick={restart}>
                <RotateCcw /> Làm lại
              </Button>
            </>
          ) : (
            <Button
              autoFocus
              onClick={() => {
                setI((n) => n + 1);
                setDone(false);
              }}
            >
              Đoạn tiếp <ArrowRight />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Whole({ answer, onListen }: { answer: DailyAnswer; onListen: () => void }) {
  return (
    <section className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4">
      <h2 className="text-sm font-semibold">Đọc to cả câu trả lời một lần</h2>
      <p className="leading-relaxed" lang="en">
        {answer.lines.map((l) => l.en[0]).join(' ')}
      </p>
      <Button size="sm" variant="outline" onClick={onListen}>
        <Volume2 /> Nghe cả đoạn
      </Button>
    </section>
  );
}
