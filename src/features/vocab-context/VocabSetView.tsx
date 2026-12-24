import { ArrowRight, CheckCircle2, TableProperties } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { McqRunner } from '@/features/daily/McqRunner';
import { practiceOf, practicePassed, savePractice } from '@/lib/practice/results';
import { PARTS, partSize, partTask, type PartId, type VocabSet } from '@/lib/vocab-context';
import { ClozePart } from './ClozePart';
import { ParaphraseTable } from './ParaphraseTable';
import { SummaryDrag } from './SummaryDrag';

/** One "Ôn từ" set: its four parts and the paraphrase table. */
export function VocabSetView({ set }: { set: VocabSet }) {
  const [view, setView] = useState<PartId | 'table'>(PARTS[0].id);
  const [, setFinished] = useState(0);
  const isDone = (part: PartId) => Boolean(practiceOf(partTask(set.id, part)));

  // the row of parts goes to the top of the screen, so a text and its questions fit under it
  const tabs = useRef<HTMLDivElement>(null);
  const show = (v: PartId | 'table') => {
    setView(v);
    setTimeout(() => tabs.current?.scrollIntoView({ block: 'start' }));
  };
  const finish = (part: PartId) => (score: number, total: number, passed: boolean) => {
    savePractice(partTask(set.id, part), score, total, passed);
    setFinished((n) => n + 1);
  };

  const part = PARTS.find((p) => p.id === view);
  const next = part && PARTS[PARTS.indexOf(part) + 1];
  // until the part is passed, "Làm lại câu sai" is the main button
  const main = part && practicePassed(partTask(set.id, part.id)) ? 'default' : 'outline';
  const extra = (
    <>
      {next && (
        <Button variant={main} onClick={() => show(next.id)}>
          Phần tiếp: {next.title} <ArrowRight />
        </Button>
      )}
      <Button variant={next ? 'outline' : main} onClick={() => show('table')}>
        <TableProperties /> Bảng paraphrase
      </Button>
    </>
  );

  return (
    <>
      <div ref={tabs} className="flex flex-wrap gap-2" role="group" aria-label="Chọn phần">
        {PARTS.map((p) => {
          const best = practiceOf(partTask(set.id, p.id));
          return (
            <Button key={p.id} variant={view === p.id ? 'default' : 'outline'} aria-pressed={view === p.id} onClick={() => show(p.id)} title={best && `Điểm cao nhất: ${best.best}/${best.total}`}>
              {practicePassed(partTask(set.id, p.id)) && <CheckCircle2 aria-label="Đã đạt" />}
              {p.title} {best ? `${best.best}/${best.total}` : `(${partSize(set, p.id)})`}
            </Button>
          );
        })}
        <Button variant={view === 'table' ? 'default' : 'outline'} aria-pressed={view === 'table'} onClick={() => show('table')}>
          <TableProperties /> Bảng paraphrase
        </Button>
      </div>

      {view === 'table' ? (
        <ParaphraseTable set={set} isDone={isDone} />
      ) : view === 'summary' ? (
        <SummaryDrag set={set} onFinish={finish('summary')} extra={extra} />
      ) : view === 'cloze' ? (
        <ClozePart cloze={set.cloze} onFinish={finish('cloze')} extra={extra} />
      ) : (
        <div className="max-w-3xl">
          <McqRunner key={view} items={set[view]} doneText="Đạt yêu cầu, đã xong phần này." onFinish={finish(view)} extra={extra} />
        </div>
      )}
    </>
  );
}
