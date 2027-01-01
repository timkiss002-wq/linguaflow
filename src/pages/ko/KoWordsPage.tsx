import { ArrowRight, BookA, Eye, EyeOff, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { PageBanner } from '@/features/hub/Hub';
import { useKoCards } from '@/features/ko/api';
import type { HskCard } from '@/lib/hsk/plan';
import { COURSE_WORDS } from '@/lib/ko/course';
import { cn } from '@/lib/utils';

const STATUS: Record<string, string> = { new: 'Mới', learning: 'Đang học', reviewing: 'Đang ôn', mastered: 'Đã thuộc' };
const KINDS = [
  { id: 'all', label: 'Tất cả', test: () => true },
  { id: 'due', label: 'Đến hạn', test: (c: HskCard, now: number) => Date.parse(c.due_at) <= now },
  { id: 'hard', label: 'Hay quên', test: (c: HskCard) => c.lapses > 0 },
  { id: 'mastered', label: 'Đã thuộc', test: (c: HskCard) => c.status === 'mastered' },
] as const;
const PAGE = 50;
const plain = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').normalize('NFC');

/** /ko/tu-vung — the notebook: every TOPIK I word learnt so far, with its sentence and when it comes back. */
export default function KoWordsPage() {
  const cards = useKoCards();
  const speech = useSpeech('ko');
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('all');
  const [find, setFind] = useState('');
  const [hide, setHide] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [now] = useState(() => Date.now());
  if (cards.error) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!cards.data) return <Skeleton className="h-96" />;
  const byId = new Map(cards.data.map((c) => [c.word_id, c]));
  const mine = COURSE_WORDS.flatMap((w) => (byId.has(w.id) ? [{ w, c: byId.get(w.id)! }] : []));
  if (!mine.length)
    return (
      <EmptyState
        icon={BookA}
        title="Sổ từ còn trống"
        description="Học phần Từ vựng của buổi 1, các từ của buổi sẽ tự vào đây."
        action={
          <Button asChild size="sm">
            <Link to="/ko/so-cap">Mở lộ trình TOPIK I</Link>
          </Button>
        }
      />
    );
  const due = mine.filter((x) => KINDS[1].test(x.c, now)).length;
  const test = KINDS.find((k) => k.id === kind)!.test;
  const q = plain(find.trim());
  const rows = mine.filter(({ w, c }) => test(c, now) && (!q || w.ko.includes(find.trim()) || plain(w.vi).includes(q)));
  const say = (t: string) => void speech.play(`ko:${t}`, t, 0.8);
  const when = (iso: string) => {
    const days = Math.ceil((Date.parse(iso) - now) / 86_400_000);
    return days <= 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : `${days} ngày nữa`;
  };
  return (
    <div className="space-y-4">
      <PageBanner icon={BookA} tone="teal" title="Sổ từ tiếng Hàn" description="Từ của mỗi buổi tự vào sổ khi học xong phần Từ vựng. Bấm loa hoặc bấm câu để nghe." aside={`${mine.length}/${COURSE_WORDS.length} từ`} />
      {speech.error && <SpeechErrorNotice error={speech.error} language="ko" />}
      <div className="flex flex-wrap items-center gap-2">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => {
              setKind(k.id);
              setShown(PAGE);
            }}
            className={cn('rounded-full border px-3 py-1 text-sm', kind === k.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
          >
            {k.label} <span className="tabular-nums opacity-70">{mine.filter((x) => k.test(x.c, now)).length}</span>
          </button>
        ))}
        <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Tìm từ hoặc nghĩa" className="h-9 w-52" aria-label="Tìm từ" />
        <Button size="sm" variant="outline" onClick={() => setHide((h) => !h)}>
          {hide ? <Eye /> : <EyeOff />} {hide ? 'Hiện nghĩa' : 'Che nghĩa'}
        </Button>
        {due > 0 && (
          <Button asChild size="sm" className="ml-auto">
            <Link to="/ko/so-cap/on">
              Ôn {due} từ đến hạn <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-3">Từ</th>
              <th className="p-3">Nghĩa</th>
              <th className="p-3">Ví dụ</th>
              <th className="p-3">Buổi</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3">Ôn lại</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map(({ w, c }) => (
              <tr key={w.id} className="border-b last:border-0">
                <td className="p-3">
                  <span className="flex items-center gap-2 text-lg font-medium" lang="ko">
                    <button type="button" onClick={() => say(w.ko)} className="text-muted-foreground hover:text-primary" aria-label={`Nghe ${w.ko}`}>
                      <Volume2 className="size-4" />
                    </button>
                    {w.ko}
                  </span>
                </td>
                <td className="p-3">{hide ? <span className="text-muted-foreground">•••</span> : w.vi}</td>
                <td className="p-3">
                  <button type="button" onClick={() => say(w.ex)} className="text-left hover:text-primary" lang="ko">
                    {w.ex}
                  </button>
                  {!hide && <span className="block text-xs text-muted-foreground">{w.exVi}</span>}
                </td>
                <td className="p-3 tabular-nums text-muted-foreground">{Number(w.id.slice(4, 6))}</td>
                <td className="p-3">
                  {STATUS[c.status]}
                  {c.lapses > 0 && <span className="block text-xs text-muted-foreground">quên {c.lapses} lần</span>}
                </td>
                <td className="whitespace-nowrap p-3 text-muted-foreground">{when(c.due_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-center text-sm text-muted-foreground">Không có từ nào khớp.</p>}
      </div>
      {rows.length > shown && (
        <Button variant="outline" className="w-full" onClick={() => setShown((n) => n + PAGE)}>
          Xem thêm {Math.min(PAGE, rows.length - shown)} từ
        </Button>
      )}
    </div>
  );
}
