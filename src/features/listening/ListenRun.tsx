import { ArrowRight, Headphones, Pause, Play, RotateCcw, Turtle } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LETTERS, PART_NAME, TRAPS, answerText, isNearly, isOverLimit, isRight, readStore, rightAnswer, sessionOf, type Paper, type Segment } from '@/lib/listening';
import { cn } from '@/lib/utils';
import { ListenPicture } from './ListenPicture';
import { QuestionPaper } from './QuestionPaper';
import { useSegmentAudio } from './useSegmentAudio';

/** read: the sheet before the recording · answer: hearing it, words hidden · again: a second try · shown: the answer and the words */
type Stage = 'read' | 'answer' | 'again' | 'shown';

/** What to do with the reading time the test gives before each set of questions. */
const READ_FIRST: Record<Paper['kind'], string> = {
  form: 'Nhìn từng chỗ trống và đoán trước: cần tên, con số hay đồ vật? Để ý lúc người nói sửa lại.',
  notes: 'Đọc các dòng và đoán loại từ cần điền. Câu trong đề nói khác đi, nhưng từ cần điền giữ nguyên như trong băng.',
  choice: 'Tìm chỗ khác nhau giữa các đáp án. Thường đáp án nào cũng được nhắc tới, chỉ một cái đúng ý.',
  match: 'Đọc kỹ các lựa chọn trước. Băng nói cùng ý đó bằng từ khác.',
  map: 'Tìm chỗ bắt đầu và các mốc có tên. Trái, phải tính theo hướng đang đi.',
};

/**
 * A listening lesson part by part: read the question paper, hear a few lines, answer one question, hear it once more after a
 * slip, then read the lines with the answer and the trap marked, and play any of them again. `onFirst` gets the first answer of
 * each part. Parts of an earlier lesson that went wrong come on their own sheet.
 */
export function ListenRun({ segments, onFirst, onDone }: { segments: Segment[]; onFirst: (id: string, right: boolean) => void; onDone: (firsts: Record<string, boolean>) => void }) {
  const [pos, setPos] = useState(0);
  const [stage, setStage] = useState<Stage>('read');
  const [typed, setTyped] = useState('');
  const [slips, setSlips] = useState<string[]>([]);
  const [chosen, setChosen] = useState('');
  const [note, setNote] = useState<ReactNode>(null);
  const [solved, setSolved] = useState(false);
  const [firsts, setFirsts] = useState<Record<string, boolean>>({});
  // questions of the same sheet that are not in this run were answered on another day
  const [before] = useState(() => readStore().tries);
  const sound = useSegmentAudio();
  const box = useRef<HTMLInputElement>(null);
  const seg = segments[pos]!;
  const { q, lesson } = seg;
  const session = sessionOf(seg);
  const sheet = segments.filter((g) => sessionOf(g) === session);
  const shown = stage === 'shown';
  const answering = stage === 'answer' || stage === 'again';
  const resultOf = (g: Segment) => (g.id in firsts ? firsts[g.id] : segments.includes(g) ? undefined : before[g.id]?.right);
  const two = q.kind === 'two' ? rightAnswer(q) : '';
  const fixed = stage === 'again' ? [...chosen].filter((l) => two.includes(l)).join('') : '';

  const first = (right: boolean) => {
    if (seg.id in firsts) return;
    setFirsts({ ...firsts, [seg.id]: right });
    onFirst(seg.id, right);
  };
  const hear = (from = 0) => sound.play(seg, from);
  const reveal = (right: boolean) => {
    first(right);
    setSolved(right);
    setStage('shown');
    sound.stop();
  };
  const give = (x: string) => {
    if (!answering || !x.trim() || slips.includes(x)) return;
    if (isNearly(q, x)) {
      setNote('Gần đúng rồi. Xem lại chính tả, hoặc số ít và số nhiều.');
      return;
    }
    const right = isRight(q, x);
    if (right) {
      setNote(isOverLimit(q, x) ? `Đúng, nhưng đề chỉ cho viết ${session.paper.limit}. Thi thật mà viết "${x.trim()}" là mất điểm.` : null);
      return reveal(true);
    }
    const bad = q.kind === 'two' ? [...x].filter((l) => !two.includes(l)) : [x.trim()];
    setSlips([...slips, ...bad]);
    if (stage === 'again') {
      setNote(null);
      return reveal(false);
    }
    first(false);
    setTyped('');
    const kept = [...x].filter((l) => two.includes(l)).join('');
    if (q.kind === 'two') setChosen(kept);
    setNote(q.kind === 'two' && kept ? 'Mới đúng một ý. Đoạn này đang phát lại, bạn nghe thêm để tìm ý còn lại nhé.' : 'Chưa đúng. Đoạn này đang phát lại, bạn nghe thêm một lần rồi thử lại nhé.');
    setStage('again');
    hear();
  };
  const onLetter = (letter: string) => {
    if (q.kind !== 'two') return give(letter);
    if (fixed.includes(letter)) return;
    setChosen(chosen.includes(letter) ? chosen.replace(letter, '') : chosen.length < 2 ? [...chosen, letter].sort().join('') : chosen);
  };
  const send = () => give(q.kind === 'two' ? chosen : typed);
  const next = () => {
    const after = segments[pos + 1];
    if (!after) {
      sound.stop();
      return onDone(firsts);
    }
    setPos(pos + 1);
    setTyped('');
    setSlips([]);
    setChosen('');
    setNote(null);
    setSolved(false);
    // a new sheet is read first, as in the test
    if (sessionOf(after) !== session) {
      sound.stop();
      setStage('read');
      return;
    }
    setStage('answer');
    sound.play(after);
  };

  useEffect(() => {
    if (answering && q.kind === 'gap') box.current?.focus();
  }, [answering, stage, q, pos]);
  useEffect(() => {
    // the explanation of a long sheet is far down; the next question starts at the top again
    if (stage === 'read' || stage === 'answer') window.scrollTo(0, 0);
  }, [stage, pos]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !answering || q.kind === 'gap') return;
      if (e.key === 'Enter' && q.kind === 'two' && chosen.length === 2) {
        e.preventDefault();
        return send();
      }
      const n = LETTERS.indexOf(e.key.toUpperCase());
      const count = q.kind === 'pick' ? (session.paper.options?.length ?? LETTERS.length) : q.options.length;
      if (e.key.length === 1 && n >= 0 && n < count) onLetter(LETTERS[n]!);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const speaker = sound.playing && sound.line >= 0 ? (seg.lines[sound.line]?.who ?? null) : null;
  const again = sheet.length < session.segments.length && sheet.every((g) => before[g.id]?.right === false);

  if (stage === 'read')
    return (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        <section className="space-y-4 lg:sticky lg:top-20">
          <ListenPicture lesson={lesson} speaker={null} className="rounded-2xl border shadow-soft" />
          <div>
            <p className="text-sm font-medium text-primary">
              Part {lesson.part} · {PART_NAME[lesson.part]}
              {again && <Badge variant="secondary" className="ml-2">Nghe lại đoạn sai</Badge>}
            </p>
            <h2 className="text-xl font-bold">{lesson.title}</h2>
            <p className="mt-1">{lesson.introEn}</p>
            <p className="text-sm text-muted-foreground">{lesson.intro}</p>
          </div>
          <p className="rounded-xl bg-accent/60 px-4 py-3 text-sm">
            <b className="font-semibold">Đọc đề trước khi nghe.</b> {READ_FIRST[session.paper.kind]}
          </p>
          <Button
            size="lg"
            autoFocus
            onClick={() => {
              setStage('answer');
              hear();
            }}
          >
            <Headphones /> Bắt đầu nghe
          </Button>
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <QuestionPaper session={session} resultOf={resultOf} />
        </section>
      </div>
    );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-3 lg:col-start-1 lg:row-start-1">
        <ListenPicture lesson={lesson} speaker={speaker} className={cn('rounded-2xl border shadow-soft', shown && 'lg:h-56')} />
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary" style={{ width: `${sound.ratio * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sound.playing ? (
            <Button size="sm" variant="outline" onClick={sound.pause}>
              <Pause /> Dừng
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => (sound.line >= 0 ? sound.resume() : hear())}>
              <Play /> {sound.line >= 0 ? 'Nghe tiếp' : 'Nghe lại đoạn này'}
            </Button>
          )}
          {sound.line >= 0 && (
            <Button size="sm" variant="ghost" onClick={() => hear()}>
              <RotateCcw /> Từ đầu
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={sound.toggleSlow} aria-pressed={sound.slow} className={cn(sound.slow && 'bg-accent text-primary')}>
            <Turtle /> Chậm hơn
          </Button>
          <span className="ml-auto text-sm tabular-nums text-muted-foreground">
            Đoạn {pos + 1}/{segments.length}
          </span>
        </div>
        {sound.missing && <p className="text-sm text-destructive">Chưa tải được đoạn ghi âm. Kiểm tra mạng rồi bấm nghe lại.</p>}
      </div>

      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <QuestionPaper session={session} current={seg} shown={shown} slips={slips} chosen={chosen} fixed={fixed} onLetter={onLetter} onSend={send} typed={typed} onType={setTyped} box={box} resultOf={resultOf} />
        <div aria-live="polite" className="space-y-3">
          {note && <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm">{note}</p>}
          {!shown && (
            <button type="button" onClick={() => reveal(false)} className="text-sm text-muted-foreground underline-offset-2 hover:underline">
              Chưa nghe ra, xem đáp án
            </button>
          )}
          {shown && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className={cn('font-semibold', solved && 'text-success')}>{solved ? (firsts[seg.id] ? 'Đúng ngay lần đầu.' : 'Đúng rồi, nghe lần hai là ra.') : `Đáp án: ${answerText(seg)}`}</p>
                <Button onClick={next} autoFocus>
                  {pos + 1 < segments.length ? 'Đoạn tiếp' : 'Xem kết quả'} <ArrowRight />
                </Button>
              </div>
              <Explanation segment={seg} />
            </>
          )}
        </div>
      </section>

      {shown && (
        <div className="lg:col-start-1 lg:row-start-2">
          <Script segment={seg} line={sound.line} onLine={hear} />
        </div>
      )}
    </div>
  );
}

/** Why the answer is right: the same thing on the sheet and in the recording, and what was there to mislead. */
function Explanation({ segment }: { segment: Segment }) {
  const trap = TRAPS[segment.trap.kind];
  return (
    <>
      <p className="text-sm">{segment.why}</p>
      {segment.pairs && (
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="w-2/5 pb-1 pr-3 font-medium">Đề viết</th>
              <th className="pb-1 font-medium">Băng nói</th>
            </tr>
          </thead>
          <tbody>
            {segment.pairs.map(([a, b]) => (
              <tr key={a} className="border-t align-top">
                <td className="py-1.5 pr-3">{a}</td>
                <td className="py-1.5 font-medium">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm">
        <b className="font-semibold">Bẫy: {trap.name.toLowerCase()}.</b> {trap.tip}
      </p>
      <ul className="flex flex-wrap gap-2 text-sm" aria-label="Từ trong đoạn">
        {segment.words.map(([w, vi]) => (
          <li key={w} className="rounded-full border px-3 py-1">
            <b className="font-semibold">{w}</b> · {vi}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The words of a part: the answer marked, the words that mislead underlined; a click plays from that line. */
export function Script({ segment, line, onLine, legend = true }: { segment: Segment; line: number; onLine: (n: number) => void; legend?: boolean }) {
  const alone = Object.keys(segment.lesson.cast).length === 1;
  const mark = (text: string): ReactNode => {
    const spots = [...segment.keys.map((w) => ({ w, key: true })), ...segment.trap.words.map((w) => ({ w, key: false }))]
      .map((s) => ({ ...s, at: text.indexOf(s.w) }))
      .filter((s) => s.at >= 0)
      .sort((a, b) => a.at - b.at);
    const out: ReactNode[] = [];
    let from = 0;
    for (const s of spots) {
      if (s.at < from) continue;
      out.push(text.slice(from, s.at));
      out.push(
        s.key ? (
          <mark key={s.at} className="rounded bg-[#ffe9a3] px-0.5 text-inherit dark:bg-[#6b5518]">
            {s.w}
          </mark>
        ) : (
          <span key={s.at} className="underline decoration-destructive decoration-dotted decoration-2 underline-offset-4">
            {s.w}
          </span>
        ),
      );
      from = s.at + s.w.length;
    }
    out.push(text.slice(from));
    return out;
  };
  return (
    <div className="rounded-2xl border bg-card p-2 shadow-soft">
      <ol className="space-y-0.5" aria-label="Lời thoại, bấm vào câu để nghe lại">
        {segment.lines.map((l, i) => (
          <li key={i}>
            <button type="button" onClick={() => onLine(i)} aria-current={line === i || undefined} className={cn('flex w-full gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-accent', line === i && 'bg-primary/10')}>
              {!alone && <span className="w-20 shrink-0 text-sm font-semibold text-primary">{l.who}</span>}
              <span>{mark(l.text)}</span>
            </button>
          </li>
        ))}
      </ol>
      {legend && (
        <p className="px-2 pb-1 pt-2 text-xs text-muted-foreground">
          <mark className="rounded bg-[#ffe9a3] px-0.5 text-inherit dark:bg-[#6b5518]">Tô vàng</mark> là chỗ có đáp án, <span className="underline decoration-destructive decoration-dotted decoration-2 underline-offset-4">gạch chấm</span> là chỗ dễ nhầm. Bấm vào câu để nghe
          lại.
        </p>
      )}
    </div>
  );
}

/** After the lesson: all parts one after the other, as in the test, with the words following. */
export function WholeTalk({ segments }: { segments: Segment[] }) {
  const sound = useSegmentAudio();
  const [at, setAt] = useState(-1);
  const [words, setWords] = useState(true);
  const go = (n: number, from = 0) => {
    const s = segments[n];
    setAt(s ? n : -1);
    if (s) sound.play(s, from, () => go(n + 1));
    else sound.stop();
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => (sound.playing ? sound.pause() : at >= 0 ? sound.resume() : go(0))}>
          {sound.playing ? <Pause /> : <Play />} {sound.playing ? 'Dừng' : at >= 0 ? 'Nghe tiếp' : 'Nghe liền cả bài'}
        </Button>
        <Button variant="ghost" onClick={sound.toggleSlow} aria-pressed={sound.slow} className={cn(sound.slow && 'bg-accent text-primary')}>
          <Turtle /> Chậm hơn
        </Button>
        <Button variant="ghost" onClick={() => setWords(!words)}>
          {words ? 'Ẩn lời thoại' : 'Hiện lời thoại'}
        </Button>
      </div>
      {words && segments.map((s, n) => <Script key={s.id} segment={s} line={at === n ? sound.line : -1} onLine={(i) => go(n, i)} legend={n === 0} />)}
    </div>
  );
}
