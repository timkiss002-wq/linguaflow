import { Languages } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { PageBanner } from '@/features/hub/Hub';
import { useKoParts } from '@/features/ko/api';
import { GrammarNotes } from '@/features/ko/course/GrammarNotes';
import { useKoExtra } from '@/features/ko/extra';
import { COURSE } from '@/lib/ko/course';

/** /ko/ngu-phap — the 120 patterns of the course, by session; each can be read again and practised. */
export default function KoGrammarPage() {
  const parts = useKoParts();
  const extra = useKoExtra();
  const speech = useSpeech('ko');
  const [open, setOpen] = useState<number | null>(null);
  const [find, setFind] = useState('');
  const result = new Map((parts.data ?? []).filter((p) => p.part === 'grammar').map((p) => [p.lesson, p]));
  const q = find.trim().toLocaleLowerCase('vi');
  const list = COURSE.filter((l) => !q || l.grammar.some((g) => `${g.pattern} ${g.explain}`.toLocaleLowerCase('vi').includes(q)));
  return (
    <div className="space-y-4">
      <PageBanner icon={Languages} tone="violet" title="Ngữ pháp TOPIK I" description="Mỗi buổi 2 mẫu. Bấm để đọc lại và luyện lại; câu làm sai tự quay lại trong Ôn tập." aside={`Đã học ${result.size * 2}/${COURSE.length * 2} mẫu`} />
      {speech.error && <SpeechErrorNotice error={speech.error} language="ko" />}
      <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Tìm mẫu câu hoặc ý nghĩa, ví dụ: vì, muốn, 고 싶" className="max-w-md" aria-label="Tìm ngữ pháp" />
      <ul className="space-y-2">
        {list.map((l) => {
          const r = result.get(l.n);
          const wrong = Object.entries(extra.fixes).filter(([k, f]) => f.open && k.startsWith(`${l.n}:`)).length;
          return (
            <li key={l.n} className="rounded-xl border bg-card">
              <button type="button" aria-expanded={open === l.n} onClick={() => setOpen((o) => (o === l.n ? null : l.n))} className="flex w-full items-center gap-3 p-3 text-left hover:bg-accent/50">
                <span className="w-14 shrink-0 text-sm tabular-nums text-muted-foreground">Buổi {l.n}</span>
                <span className="flex-1 font-medium" lang="ko">
                  {l.grammar.map((g) => g.pattern).join('  ·  ')}
                </span>
                {wrong > 0 && <span className="rounded-full bg-warm-soft px-2 py-0.5 text-xs font-semibold text-warm-foreground">{wrong} câu còn sai</span>}
                <span className="text-sm text-muted-foreground">{r ? `${r.score}/${r.total}` : 'Chưa học'}</span>
              </button>
              {open === l.n && (
                <div className="space-y-3 border-t p-3">
                  <GrammarNotes lesson={l} say={(t) => void speech.play(`ko:${t}`, t, 0.8)} />
                  <Button asChild size="sm">
                    <Link to={`/ko/so-cap/buoi-${l.n}?phan=grammar`}>{r ? 'Luyện lại' : 'Học phần này'}</Link>
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="p-6 text-center text-sm text-muted-foreground">Không có mẫu nào khớp.</p>}
    </div>
  );
}
