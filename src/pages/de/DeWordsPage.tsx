import { BookA, Eye, EyeOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useDeProgress } from '@/features/de/store';
import { PlayButton, WordText } from '@/features/de/Word';
import { PageBanner } from '@/features/hub/Hub';
import { lessonOfWord, WORDS, type Article } from '@/lib/de/course';
import { cn } from '@/lib/utils';

const STATUS: Record<string, string> = { new: 'Mới', learning: 'Đang học', reviewing: 'Đang ôn', mastered: 'Đã thuộc' };
const KINDS: { id: Article | 'all' | 'due' | 'other'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'due', label: 'Đến hạn' },
  { id: 'der', label: 'der' },
  { id: 'die', label: 'die' },
  { id: 'das', label: 'das' },
  { id: 'other', label: 'Không phải danh từ' },
];
const plain = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/** /de/tu-vung — the notebook: the words learnt so far, nouns in the colour of their article. */
export default function DeWordsPage() {
  const p = useDeProgress();
  const speech = useSpeech('de');
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('all');
  const [find, setFind] = useState('');
  const [hide, setHide] = useState(false);
  const [now] = useState(() => Date.now());
  const mine = useMemo(() => WORDS.filter((w) => p.cards[w.id]), [p]);
  const rows = mine.filter((w) => {
    if (kind === 'due' ? Date.parse(p.cards[w.id]!.due_at) > now : kind === 'other' ? w.art : kind !== 'all' && w.art !== kind) return false;
    return !find.trim() || plain(`${w.de} ${w.vi}`).includes(plain(find.trim()));
  });
  if (!mine.length)
    return (
      <EmptyState
        icon={BookA}
        title="Sổ từ còn trống"
        description="Học phần Từ vựng của bài 1, 10 từ đầu tiên sẽ vào đây."
        action={
          <Button asChild size="sm">
            <Link to="/de">Về Hôm nay</Link>
          </Button>
        }
      />
    );
  const when = (iso: string) => {
    const days = Math.ceil((Date.parse(iso) - now) / 86_400_000);
    return days <= 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : `${days} ngày nữa`;
  };
  return (
    <div className="space-y-4">
      <PageBanner icon={BookA} tone="teal" title="Sổ từ tiếng Đức" description={<>Màu theo giống: <b className="text-blue-700 dark:text-blue-400">der</b>, <b className="text-rose-700 dark:text-rose-400">die</b>, <b className="text-emerald-700 dark:text-emerald-400">das</b>. Từ của mỗi bài tự vào sổ khi học xong.</>} aside={`${mine.length}/${WORDS.length} từ`} />
      {speech.error && <SpeechErrorNotice error={speech.error} language="de" />}
      <div className="flex flex-wrap items-center gap-2">
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={cn('rounded-full border px-3 py-1 text-sm', kind === k.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}>
            {k.label}
          </button>
        ))}
        <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Tìm từ hoặc nghĩa" className="h-9 w-52" aria-label="Tìm từ" />
        <Button size="sm" variant="outline" onClick={() => setHide((h) => !h)}>
          {hide ? <Eye /> : <EyeOff />} {hide ? 'Hiện nghĩa' : 'Che nghĩa'}
        </Button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-3">Từ</th>
              <th className="p-3">Số nhiều</th>
              <th className="p-3">Nghĩa</th>
              <th className="p-3">Ví dụ</th>
              <th className="p-3">Bài</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3">Ôn lại</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => {
              const c = p.cards[w.id]!;
              return (
                <tr key={w.id} className="border-b last:border-0">
                  <td className="p-3">
                    <span className="flex items-center gap-1 text-base">
                      <PlayButton onClick={() => void speech.play(`w:${w.id}`, w.de, 0.85)} label={`Nghe ${w.de}`} />
                      <WordText w={w} />
                    </span>
                  </td>
                  <td className="p-3 text-muted-foreground" lang="de">
                    {w.plural ? `die ${w.plural}` : '–'}
                  </td>
                  <td className="p-3">
                    <span aria-hidden>{w.pic}</span> {hide ? <span className="text-muted-foreground">•••</span> : w.vi}
                  </td>
                  <td className="p-3">
                    <span lang="de">{w.ex}</span>
                    {!hide && <span className="block text-xs text-muted-foreground">{w.exVi}</span>}
                  </td>
                  <td className="p-3 tabular-nums text-muted-foreground">{lessonOfWord(w.id)}</td>
                  <td className="p-3">
                    {STATUS[c.status]}
                    {c.lapses > 0 && <span className="block text-xs text-muted-foreground">quên {c.lapses} lần</span>}
                  </td>
                  <td className="whitespace-nowrap p-3 text-muted-foreground">{when(c.due_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-center text-sm text-muted-foreground">Không có từ nào khớp.</p>}
      </div>
    </div>
  );
}
