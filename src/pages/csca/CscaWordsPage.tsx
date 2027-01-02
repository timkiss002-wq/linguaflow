import { BookA, Eye, EyeOff, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { Vi, Zh } from '@/features/csca/Rich';
import { useCsca } from '@/features/csca/store';
import { PageBanner } from '@/features/hub/Hub';
import { SUBJECTS, WORDS } from '@/lib/csca/content';
import type { Subject } from '@/lib/csca/progress';
import { cn } from '@/lib/utils';

const STATUS: Record<string, string> = { new: 'Mới', learning: 'Đang học', reviewing: 'Đang ôn', mastered: 'Đã thuộc' };
const SHOW = [
  { id: 'learnt', label: 'Đã học' },
  { id: 'due', label: 'Đến hạn' },
  { id: 'all', label: 'Tất cả' },
] as const;
const plain = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/** /zh/csca/tu-vung — the notebook of the CSCA words alone; the HSK words stay in /zh/tu-vung. */
export default function CscaWordsPage() {
  const p = useCsca();
  const speech = useSpeech('zh');
  const [subject, setSubject] = useState<Subject>('zh');
  const [show, setShow] = useState<(typeof SHOW)[number]['id']>(() => (Object.keys(p.cards).length ? 'learnt' : 'all'));
  const [find, setFind] = useState('');
  const [hide, setHide] = useState(false);
  const [now] = useState(() => Date.now());
  const mine = WORDS.filter((w) => w.subject === subject);
  const rows = mine.filter((w) => {
    const c = p.cards[w.id];
    if (show !== 'all' && (!c || (show === 'due' && Date.parse(c.due_at) > now))) return false;
    return !find.trim() || plain(`${w.hz} ${w.py} ${w.py.replace(/\s/g, '')} ${w.vi}`).includes(plain(find.trim()));
  });
  const when = (iso: string) => {
    const days = Math.ceil((Date.parse(iso) - now) / 86_400_000);
    return days <= 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : `${days} ngày nữa`;
  };
  const pill = (on: boolean) => cn('rounded-full border px-3 py-1 text-sm', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40');
  return (
    <div className="space-y-4">
      <PageBanner icon={BookA} tone="teal" title="Sổ từ CSCA" description="Chỉ có từ của kỳ thi CSCA, tách riêng với Sổ từ HSK. Từ tự vào sổ khi bạn làm xong bài của nhóm từ đó." aside={`${WORDS.filter((w) => p.cards[w.id]).length}/${WORDS.length} từ đã học`} />
      {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}
      <div className="flex flex-wrap items-center gap-2">
        {SUBJECTS.map((s) => (
          <button key={s.id} type="button" aria-pressed={subject === s.id} onClick={() => setSubject(s.id)} className={pill(subject === s.id)}>
            {s.id === 'zh' ? 'Tiếng Trung xã hội' : 'Thuật ngữ toán'}
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        {SHOW.map((k) => (
          <button key={k.id} type="button" aria-pressed={show === k.id} onClick={() => setShow(k.id)} className={pill(show === k.id)}>
            {k.label}
          </button>
        ))}
        <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Tìm chữ, pinyin hoặc nghĩa" className="h-9 w-56" aria-label="Tìm từ" />
        <Button size="sm" variant="outline" onClick={() => setHide((h) => !h)}>
          {hide ? <Eye /> : <EyeOff />} {hide ? 'Hiện pinyin và nghĩa' : 'Che pinyin và nghĩa'}
        </Button>
        <span className="text-sm text-muted-foreground">{rows.length} từ</span>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>{['Từ', 'Pinyin', 'Nghĩa', subject === 'zh' ? 'Ví dụ' : 'Cách nói trong đề', 'Chặng', 'Trạng thái', 'Ôn lại'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((w) => {
              const c = p.cards[w.id];
              return (
                <tr key={w.id} className="border-b last:border-0">
                  <td className="whitespace-nowrap p-3">
                    <button type="button" className="mr-2 align-middle text-muted-foreground hover:text-foreground" onClick={() => void speech.play(w.id, w.hz, 0.85)} aria-label={`Nghe ${w.hz}`}>
                      <Volume2 className="size-4" />
                    </button>
                    <b lang="zh" className="text-xl">{w.hz}</b>
                  </td>
                  <td className="p-3 text-muted-foreground">{hide ? '•••' : w.py}</td>
                  <td className="p-3">{hide ? <span className="text-muted-foreground">•••</span> : <Vi text={w.vi} />}</td>
                  <td className="p-3">
                    <Zh text={w.zh} className="text-base" />
                    {!hide && <span className="block text-xs text-muted-foreground"><Vi text={w.ex} /></span>}
                  </td>
                  <td className="p-3 tabular-nums text-muted-foreground">{w.stage}</td>
                  <td className="whitespace-nowrap p-3">
                    {c ? STATUS[c.status] : <span className="text-muted-foreground">Chưa học</span>}
                    {!!c?.lapses && <span className="block text-xs text-muted-foreground">quên {c.lapses} lần</span>}
                  </td>
                  <td className="whitespace-nowrap p-3 text-muted-foreground">{c ? when(c.due_at) : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="p-6 text-center text-sm text-muted-foreground">Chưa có từ nào ở mục này.</p>}
      </div>
    </div>
  );
}
