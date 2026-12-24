import { CheckCircle2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useImportWords, useVocabulary } from '@/features/vocabulary/api';
import { readWrong } from '@/lib/practice-daily';
import { cn } from '@/lib/utils';
import { PARTS, paraphraseRows, toVocabRows, type ParaRow, type ParaWord, type PartId, type VocabSet } from '@/lib/vocab-context';

/** Other ways to say the words of a set, open part by part as the parts are done; any of them can be saved to the notebook. */
export function ParaphraseTable({ set, isDone }: { set: VocabSet; isDone: (part: PartId) => boolean }) {
  const vocab = useVocabulary();
  const imp = useImportWords();
  const navigate = useNavigate();
  const rows = paraphraseRows(set, isDone, readWrong());
  const left = PARTS.filter((p) => !isDone(p.id));

  const have = new Set((vocab.data ?? []).filter((w) => w.language === 'en').map((w) => w.term.trim().toLowerCase()));
  const saved = (w: string) => have.has(w.toLowerCase());
  const fresh = (list: ParaRow[]) => toVocabRows(list).filter((r) => !saved(r.term));
  const all = fresh(rows);
  const missed = fresh(rows.filter((r) => r.missed));

  const add = async (list: ReturnType<typeof toVocabRows>) => {
    try {
      const { inserted, duplicates } = await imp.mutateAsync({ rows: list, language: 'en' });
      toast.success(`Đã thêm ${inserted} từ vào Sổ từ${duplicates ? ` (${duplicates} từ đã có sẵn)` : ''}. Chúng sẽ xuất hiện trong Ôn tập.`, {
        action: { label: 'Mở Sổ từ', onClick: () => navigate('/vocabulary') },
      });
    } catch {
      toast.error('Chưa thêm được. Kiểm tra kết nối rồi thử lại.');
    }
  };

  const words = (row: ParaRow, list: ParaWord[]) =>
    list.length ? (
      <ul className="space-y-2.5">
        {list.map((w) => (
          <li key={w.w} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p>
                <b className="font-semibold" lang="en">
                  {w.w}
                </b>{' '}
                <span className="text-muted-foreground">{w.vi}</span>
              </p>
              <p className="text-[13px] text-muted-foreground" lang="en">
                {w.ex}
              </p>
            </div>
            {saved(w.w) ? (
              <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs text-success">
                <CheckCircle2 className="size-3.5" aria-hidden /> Đã có
              </span>
            ) : (
              <Button size="sm" variant="ghost" className="h-7 shrink-0 px-2" disabled={imp.isPending || vocab.isPending} onClick={() => add(fresh([row]).filter((r) => r.term === w.w))} aria-label={`Lưu "${w.w}" vào Sổ từ`}>
                <Plus /> Lưu
              </Button>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <span className="text-muted-foreground max-md:hidden" aria-hidden>
        –
      </span>
    );

  if (!rows.length) return <p className="max-w-3xl rounded-xl border border-dashed bg-card p-6 text-center text-muted-foreground">Làm xong phần nào, các từ cùng nghĩa và trái nghĩa của phần đó hiện ở đây.</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
        <p className="mr-auto text-sm text-muted-foreground">
          {rows.length} từ của bạn, {toVocabRows(rows).length} cách nói khác.
          {left.length > 0 && ` Còn khóa: ${left.map((p) => p.title).join(', ')}.`}
        </p>
        {missed.length > 0 && missed.length < all.length && (
          <Button size="sm" onClick={() => add(missed)} disabled={imp.isPending || vocab.isPending}>
            <Plus /> Lưu {missed.length} từ của câu sai
          </Button>
        )}
        <Button size="sm" variant={missed.length > 0 && missed.length < all.length ? 'outline' : 'default'} onClick={() => add(all)} disabled={!all.length || imp.isPending || vocab.isPending} data-save-all>
          <Plus /> {all.length ? `Lưu cả ${all.length} từ vào Sổ từ` : 'Đã lưu hết vào Sổ từ'}
        </Button>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-[15px] max-md:block">
          <thead className="bg-muted/60 text-left text-sm text-muted-foreground max-md:hidden">
            <tr>
              <th className="w-1/4 px-4 py-2 font-semibold">Từ của bạn</th>
              <th className="px-4 py-2 font-semibold">Cùng nghĩa</th>
              <th className="w-[34%] px-4 py-2 font-semibold">Trái nghĩa</th>
            </tr>
          </thead>
          <tbody className="divide-y max-md:block">
            {rows.map((r) => (
              <tr key={r.t} className="align-top max-md:block max-md:py-2" data-row={r.t}>
                <td className={cn('px-4 py-3 max-md:block max-md:py-1.5', r.missed && 'border-l-4 border-destructive')}>
                  <p className="font-semibold" lang="en">
                    {r.t}
                  </p>
                  <p className="text-muted-foreground">{r.vi}</p>
                  {r.missed && <p className="text-xs font-medium text-destructive">Bạn đã sai câu này</p>}
                </td>
                <td className="px-4 py-3 max-md:block max-md:py-1.5">{words(r, r.syn)}</td>
                <td className="px-4 py-3 max-md:block max-md:py-1.5">
                  {r.ant.length > 0 && <p className="mb-1 text-xs font-semibold text-muted-foreground md:hidden">Trái nghĩa</p>}
                  {words(r, r.ant)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
