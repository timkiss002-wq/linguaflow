import { ClipboardPaste, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toUserMessage } from '@/lib/errors';
import { useAddWritingSentences, type WritingSentence } from './api';
import { parsePaste } from './logic';

/** Add many at once: copy rows from a Google Sheet (4 columns) or type "cụm | nghĩa | câu Việt | câu Anh" per line. */
export function PasteDialog({ existing }: { existing: WritingSentence[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const add = useAddWritingSentences();
  const parsed = useMemo(() => {
    const p = parsePaste(text);
    const have = new Set(existing.map((w) => w.phrase_en.toLowerCase()));
    const fresh = p.rows.filter((r) => !have.has(r.phrase_en.toLowerCase()));
    return { ...p, fresh, already: p.rows.length - fresh.length };
  }, [text, existing]);

  const run = () =>
    add.mutate(parsed.fresh, {
      onSuccess: ({ inserted }) => {
        toast.success(`Đã thêm ${inserted} câu`);
        setText('');
        setOpen(false);
      },
      onError: (e) => toast.error(toUserMessage(e)),
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <ClipboardPaste /> Dán nhiều câu
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Dán nhiều câu cùng lúc</DialogTitle>
        <DialogDescription>
          Mỗi dòng một câu, 4 cột: <em>cụm từ · nghĩa tiếng Việt · câu tiếng Việt · câu tiếng Anh</em>. Copy thẳng các dòng từ Google Sheets, hoặc ngăn cột bằng dấu |.
        </DialogDescription>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} aria-label="Các câu cần thêm" className="font-mono text-xs" />
        {text.trim() && (
          <div className="space-y-1 text-sm" aria-live="polite">
            <p>
              Sẽ thêm <strong>{parsed.fresh.length}</strong> câu{parsed.already > 0 && ` · ${parsed.already} cụm đã có trong sổ`}
            </p>
            {parsed.skipped.length > 0 && (
              <ul className="max-h-24 list-disc overflow-auto pl-5 text-destructive">
                {parsed.skipped.map((s) => (
                  <li key={s.line}>
                    Dòng {s.line}: {s.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Huỷ
          </Button>
          <Button onClick={run} disabled={parsed.fresh.length === 0 || add.isPending}>
            {add.isPending && <Loader2 className="animate-spin" />} Thêm {parsed.fresh.length || ''}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
