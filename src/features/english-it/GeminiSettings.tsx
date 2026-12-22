import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { readKey, readModel, saveSettings, testKey } from '@/lib/english-it/gemini';

/** Where the learner pastes their own Gemini key. */
export function GeminiSettings({ onSaved }: { onSaved: () => void }) {
  const [key, setKey] = useState(readKey);
  const [model, setModel] = useState(readModel);
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; text?: string }>({});

  const save = async () => {
    setState({ busy: true });
    try {
      await testKey(key, model);
      saveSettings(key, model);
      setState({ ok: true, text: 'Key dùng được. Đã lưu trên trình duyệt này.' });
      onSaved();
    } catch (e) {
      setState({ text: (e as Error).message });
    }
  };
  const remove = () => {
    saveSettings('', model);
    setKey('');
    setState({ ok: true, text: 'Đã xóa key.' });
    onSaved();
  };

  return (
    <Card className="max-w-4xl">
      <CardContent className="space-y-4 p-4">
        <p className="text-sm text-muted-foreground">
          Lấy key miễn phí ở{' '}
          <a className="underline underline-offset-2" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            Google AI Studio
          </a>
          . Key chỉ lưu trên trình duyệt này. Câu bạn viết được gửi tới Google để chấm, nên đừng ghi thông tin riêng tư.
        </p>
        <form
          className="grid gap-3 sm:grid-cols-[1fr_16rem_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="gemini-key">API key Gemini</Label>
            <Input id="gemini-key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gemini-model">Model</Label>
            <Input id="gemini-model" autoComplete="off" spellCheck={false} value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={!key.trim() || state.busy}>
              {state.busy ? 'Đang thử…' : 'Lưu key'}
            </Button>
            {readKey() && (
              <Button type="button" variant="outline" onClick={remove}>
                Xóa key
              </Button>
            )}
          </div>
        </form>
        {state.text && (
          <p className={state.ok ? 'text-sm text-success' : 'text-sm text-destructive'} role="status">
            {state.text}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
