import { BookOpen, Keyboard, Pencil, Search, Trash2, Volume2 } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useSpeech } from '@/features/audio/useSpeech';
import { TypingDots } from '@/features/vocabulary/TypingDots';
import { useDeleteWritingSentences, useWritingSentences, type WritingSentence } from '@/features/writingnotebook/api';
import { EntryDialog } from '@/features/writingnotebook/EntryDialog';
import { clozeOf, matchesQuery, ROUND_SIZE } from '@/features/writingnotebook/logic';
import { PasteDialog } from '@/features/writingnotebook/PasteDialog';
import { toUserMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '—');

/** The English sentence with the phrase in bold, so it is easy to see what the sentence is about. */
function Sentence({ w }: { w: WritingSentence }) {
  const c = clozeOf(w);
  if (!c) return <>{w.sentence_en}</>;
  return (
    <>
      {c.before}
      <strong className="text-primary">{c.answer}</strong>
      {c.after}
    </>
  );
}

export default function WritingNotebookPage() {
  const list = useWritingSentences();
  const remove = useDeleteWritingSentences();
  const speech = useSpeech('en');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<WritingSentence | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const all = useMemo(() => list.data ?? [], [list.data]);
  const rows = useMemo(() => all.filter((w) => matchesQuery(w, q)), [all, q]);
  const selectedIds = [...selected].filter((id) => all.some((w) => w.id === id));
  const allOn = rows.length > 0 && rows.every((w) => selected.has(w.id));
  const toggle = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  const practiceHref = (ids: string[]) => `/writing-notebook/practice${ids.length ? `?ids=${ids.join(',')}` : ''}`;

  const deleteSelected = () =>
    remove.mutate(selectedIds, {
      onSuccess: (ids) => (toast.success(`Đã xoá ${ids.length} câu`), setSelected(new Set())),
      onError: (e) => toast.error(toUserMessage(e)),
    });

  return (
    <>
      <PageHeader
        title="Sổ từ writing"
        description="Các cụm và câu Writing của bạn. Luyện theo 3 bước: nghe và gõ lại → nhìn tiếng Việt gõ tiếng Anh → bài đục lỗ."
        actions={
          <>
            <PasteDialog existing={all} />
            <EntryDialog existing={all} />
          </>
        }
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm cụm từ, nghĩa (không dấu cũng được), câu…" aria-label="Tìm trong Sổ từ writing" className="pl-9" />
          </div>
          {all.length > 0 && (
            <Button size="sm" asChild>
              <Link to={practiceHref([])}>
                <Keyboard /> Luyện {Math.min(ROUND_SIZE, all.length)} câu (3 bước)
              </Link>
            </Button>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/40 bg-accent/50 px-3 py-2 text-sm" role="region" aria-label="Đã chọn">
            <span className="font-medium">Đã chọn {selectedIds.length} câu</span>
            <Button size="sm" asChild>
              <Link to={practiceHref(selectedIds)}>
                <Keyboard /> Luyện các câu này
              </Link>
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(true)} disabled={remove.isPending}>
              <Trash2 /> Xoá
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())} className="ml-auto">
              Bỏ chọn
            </Button>
          </div>
        )}

        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isPending ? (
          <Skeleton className="h-80" />
        ) : all.length === 0 ? (
          <EmptyState icon={BookOpen} title="Sổ từ writing còn trống" description="Thêm từng câu bằng nút “Thêm câu”, hoặc dán nhiều dòng từ Google Sheets bằng “Dán nhiều câu”." />
        ) : rows.length === 0 ? (
          <EmptyState icon={Search} title="Không có câu nào khớp" description="Thử từ khoá khác." />
        ) : (
          <>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {rows.length} câu
            </p>
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full min-w-[960px] text-sm">
                <thead className="bg-muted/60 text-left text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="w-8 p-2">
                      <input type="checkbox" aria-label="Chọn tất cả" checked={allOn} onChange={(e) => toggle(rows.map((w) => w.id), e.target.checked)} />
                    </th>
                    <th className="w-8 p-2" />
                    <th className="min-w-48 p-2">Cụm từ</th>
                    <th className="min-w-48 p-2">Nghĩa</th>
                    <th className="min-w-64 p-2">Câu tiếng Việt</th>
                    <th className="min-w-72 p-2">Câu tiếng Anh</th>
                    <th className="w-20 p-2">Level</th>
                    <th className="w-24 p-2">Luyện gần nhất</th>
                    <th className="w-10 p-2" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((w) => (
                    <Fragment key={w.id}>
                      <tr className={cn('align-top hover:bg-muted/30', selected.has(w.id) && 'bg-accent/40')}>
                        <td className="p-2">
                          <input type="checkbox" aria-label={`Chọn ${w.phrase_en}`} checked={selected.has(w.id)} onChange={(e) => toggle([w.id], e.target.checked)} />
                        </td>
                        <td className="p-1">
                          <button type="button" onClick={() => speech.play(`wn:${w.id}`, w.sentence_en, 0.9)} aria-label={`Nghe câu: ${w.phrase_en}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                            <Volume2 className="size-4" />
                          </button>
                        </td>
                        <td className="p-2 font-medium" lang="en">
                          {w.phrase_en}
                        </td>
                        <td className="p-2 text-muted-foreground">{w.phrase_vi}</td>
                        <td className="p-2">{w.sentence_vi}</td>
                        <td className="p-2" lang="en">
                          <Sentence w={w} />
                        </td>
                        <td className="p-2">
                          <TypingDots level={w.level} />
                        </td>
                        <td className="p-2 whitespace-nowrap text-muted-foreground">{date(w.last_practiced_at)}</td>
                        <td className="p-1">
                          <button type="button" onClick={() => setEditing(w)} aria-label={`Sửa ${w.phrase_en}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                            <Pencil className="size-4" />
                          </button>
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <EntryDialog existing={all} editing={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} title={`Xoá ${selectedIds.length} câu?`} description="Lịch sử luyện của các câu này cũng bị xoá." confirmLabel="Xoá" destructive onConfirm={deleteSelected} />
    </>
  );
}
