import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GapRunner } from '@/features/gapfill/GapRunner';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { setFor } from '@/lib/gapfill';
import { LIGHT_FROM, LIGHT_GAPS, type Task } from '@/lib/roadmap/plan';

const INTRO = (
  <>
    Đọc câu tiếng Việt, điền các từ còn thiếu vào câu tiếng Anh: collocation, động từ cần chia, word form và từ ngữ pháp của cấu trúc. Bí thì bấm “Gợi ý chữ đầu”; đáp án hiện sau khi kiểm
    tra. Mỗi từ một ô: gõ đủ số chữ cái thì tự sang ô sau (hoặc bấm dấu cách). Ô sai phải gõ lại đúng mới sang câu tiếp. Enter để kiểm tra / sang câu tiếp. Chưa biết làm thì bấm “Chưa biết — xem đáp án” (tính là sai, câu sẽ quay lại ngày mai). Câu sai quay lại ngày mai, câu đúng quay lại sau vài ngày.{' '}
    <Link to="/cau-ngu-phap" className="underline underline-offset-2">
      Xem các cấu trúc
    </Link>
  </>
);

/** /cau-duc-lo/:date — the day's gap-fill Writing & Speaking sentences (new structure + spaced reviews). */
export default function GapDayPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="gapfill" title="Câu đục lỗ Writing & Speaking" intro={INTRO} empty="Bài này có vào thứ Ba hằng tuần." wide>
      {({ task, save }) => <Run date={date} task={task} save={save} />}
    </PracticeShell>
  );
}

function Run({ date, task, save }: { date: string; task: Task; save: (score: number, total: number, answers?: unknown, passed?: boolean) => void }) {
  const set = useMemo(() => setFor(date, Boolean(task.gap?.review), date >= LIGHT_FROM ? LIGHT_GAPS : undefined), [date, task]);
  return <GapRunner date={date} ids={set.ids} fresh={set.fresh} opened={set.opened} onFinish={(s, t, passed) => save(s, t, undefined, passed)} />;
}
