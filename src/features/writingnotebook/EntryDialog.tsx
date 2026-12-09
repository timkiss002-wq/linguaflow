import { Loader2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toUserMessage } from '@/lib/errors';
import { useAddWritingSentences, useUpdateWritingSentence, type WritingSentence } from './api';
import { FORM_ERROR_TEXT, validateRow } from './logic';

const empty = { phrase_en: '', phrase_vi: '', sentence_vi: '', sentence_en: '', topic: '' };

/** Add one entry, or edit `editing` (then the dialog opens by itself and has no trigger button). */
export function EntryDialog({ editing, onClose, existing }: { editing?: WritingSentence | null; onClose?: () => void; existing: WritingSentence[] }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const add = useAddWritingSentences();
  const update = useUpdateWritingSentence();
  const isOpen = open || Boolean(editing);

  useEffect(() => {
    if (editing) setForm({ phrase_en: editing.phrase_en, phrase_vi: editing.phrase_vi, sentence_vi: editing.sentence_vi, sentence_en: editing.sentence_en, topic: editing.topic ?? '' });
  }, [editing]);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setError(null);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };
  const close = () => {
    setOpen(false);
    setError(null);
    onClose?.();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const row = { phrase_en: form.phrase_en.trim(), phrase_vi: form.phrase_vi.trim(), sentence_vi: form.sentence_vi.trim(), sentence_en: form.sentence_en.trim(), topic: form.topic.trim() || null };
    const err = validateRow(row);
    if (err) return setError(FORM_ERROR_TEXT[err]);
    if (existing.some((w) => w.id !== editing?.id && w.phrase_en.toLowerCase() === row.phrase_en.toLowerCase())) return setError(`"${row.phrase_en}" đã có trong Sổ từ writing.`);
    if (editing) {
      update.mutate({ id: editing.id, patch: row }, { onSuccess: () => (toast.success('Đã lưu'), close()), onError: (er) => toast.error(toUserMessage(er)) });
    } else {
      add.mutate([row], {
        onSuccess: () => {
          toast.success(`Đã thêm "${row.phrase_en}"`);
          setForm(empty);
        },
        onError: (er) => toast.error(toUserMessage(er)),
      });
    }
  };

  const busy = add.isPending || update.isPending;
  return (
    <Dialog open={isOpen} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      {!editing && (
        <DialogTrigger asChild>
          <Button size="sm">
            <Plus /> Thêm câu
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogTitle>{editing ? 'Sửa câu writing' : 'Thêm câu writing'}</DialogTitle>
        <DialogDescription>Cụm từ phải nằm nguyên văn trong câu tiếng Anh — ở bước 3 cụm đó sẽ bị đục lỗ.</DialogDescription>
        <form onSubmit={submit} className="grid gap-3">
          <div className="space-y-1">
            <Label htmlFor="ws-phrase">Cụm từ (tiếng Anh)</Label>
            <Input id="ws-phrase" value={form.phrase_en} onChange={set('phrase_en')} maxLength={200} autoFocus lang="en" placeholder="substantial government funding" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ws-phrase-vi">Nghĩa tiếng Việt của cụm</Label>
            <Input id="ws-phrase-vi" value={form.phrase_vi} onChange={set('phrase_vi')} maxLength={300} placeholder="chính phủ phải chi một khoản ngân sách đáng kể" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ws-sentence-vi">Câu tiếng Việt</Label>
            <Textarea id="ws-sentence-vi" value={form.sentence_vi} onChange={set('sentence_vi')} maxLength={600} rows={2} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ws-sentence-en">Câu tiếng Anh (chứa nguyên cụm trên)</Label>
            <Textarea id="ws-sentence-en" value={form.sentence_en} onChange={set('sentence_en')} maxLength={600} rows={2} lang="en" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ws-topic">Chủ đề (không bắt buộc)</Label>
            <Input id="ws-topic" value={form.topic} onChange={set('topic')} maxLength={60} placeholder="Education" />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              {editing ? 'Huỷ' : 'Xong'}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} {editing ? 'Lưu' : 'Thêm'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
