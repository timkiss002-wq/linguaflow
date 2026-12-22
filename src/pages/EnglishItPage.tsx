import { Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { AiRunner } from '@/features/english-it/AiRunner';
import { FixedRunner } from '@/features/english-it/FixedRunner';
import { GeminiSettings } from '@/features/english-it/GeminiSettings';
import { AI_SETS, EXERCISES, exerciseTask } from '@/lib/english-it';
import { readKey, readUsage } from '@/lib/english-it/gemini';
import { practiceOf, savePractice } from '@/lib/practice/results';

const time = (t: number) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

/** /tieng-anh-cntt — English for IT: exercises with a fixed key first, then translation marked by Gemini in batches. */
export default function EnglishItPage() {
  const [step, setStep] = useState<1 | 2>(1);
  const [exId, setExId] = useState(EXERCISES[0]!.id);
  const [setId, setSetId] = useState(AI_SETS[0]!.id);
  const [settings, setSettings] = useState(false);
  const [usage, setUsage] = useState(() => readUsage());
  const [, setSaved] = useState(0);
  const refresh = useCallback(() => setUsage(readUsage()), []);

  // unlock by itself when the wait is over
  useEffect(() => {
    if (!usage.blockedUntil) return;
    const t = setTimeout(refresh, Math.max(1000, usage.blockedUntil - Date.now() + 500));
    return () => clearTimeout(t);
  }, [usage.blockedUntil, refresh]);

  const save = useCallback((id: string, score: number, total: number) => {
    savePractice(exerciseTask(id), score, total, true);
    setSaved((n) => n + 1);
  }, []);
  const aiDone = useCallback((score: number, total: number) => save(`ai-${setId}`, score, total), [save, setId]);

  const ex = EXERCISES.find((e) => e.id === exId)!;
  const set = AI_SETS.find((s) => s.id === setId)!;
  const missing = set.after.filter((id) => !practiceOf(exerciseTask(id)));
  const hasKey = Boolean(readKey());
  const mark = (id: string) => {
    const r = practiceOf(exerciseTask(id));
    return r ? ` ✓ ${r.best}/${r.total}` : '';
  };

  return (
    <div className="space-y-5 pb-6">
      <PageHeader title="Tiếng Anh CNTT" description="Tiếng Anh chuyên ngành công nghệ thông tin: dạng từ, quá khứ đơn và hiện tại hoàn thành." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn bước">
        <Button variant={step === 1 ? 'secondary' : 'ghost'} aria-pressed={step === 1} onClick={() => setStep(1)}>
          Bước 1: Làm theo đáp án
        </Button>
        <Button variant={step === 2 ? 'secondary' : 'ghost'} aria-pressed={step === 2} onClick={() => setStep(2)}>
          Bước 2: Viết câu, AI chấm
        </Button>
      </div>

      {step === 1 ? (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn bài">
            {EXERCISES.map((e) => (
              <Button key={e.id} variant={e.id === exId ? 'default' : 'outline'} aria-pressed={e.id === exId} onClick={() => setExId(e.id)}>
                {e.title}
                {mark(e.id)}
              </Button>
            ))}
          </div>
          <FixedRunner key={ex.id} ex={ex} onDone={(s, t) => save(ex.id, s, t)} />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted-foreground tabular-nums">
              Hôm nay đã dùng {usage.tokens.toLocaleString('vi-VN')} token, {usage.calls} lần chấm.
            </span>
            <Button size="sm" variant="outline" aria-expanded={settings || !hasKey} onClick={() => setSettings((v) => !v)}>
              Cài đặt Gemini
            </Button>
          </div>
          {(settings || !hasKey) && <GeminiSettings onSaved={refresh} />}
          {usage.blockedUntil && (
            <div className="max-w-4xl rounded-lg border border-destructive/40 bg-destructive/5 p-4" role="alert">
              <p className="font-semibold">{usage.reason === 'day' ? 'Hết token miễn phí hôm nay' : 'Gửi quá nhanh, tạm khóa chấm'}</p>
              <p className="text-sm text-muted-foreground">Nút chấm mở lại lúc {time(usage.blockedUntil)}. Câu đã viết vẫn được giữ, Bước 1 vẫn làm bình thường.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn phần">
            {AI_SETS.map((s) => (
              <Button key={s.id} variant={s.id === setId ? 'default' : 'outline'} aria-pressed={s.id === setId} onClick={() => setSetId(s.id)}>
                {s.title}
                {mark(`ai-${s.id}`)}
              </Button>
            ))}
          </div>
          {missing.length ? (
            <p className="flex max-w-4xl items-center gap-2 rounded-lg border p-4">
              <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              Làm xong Bài {missing.join(' và Bài ')} ở Bước 1 để mở phần này.
            </p>
          ) : (
            <AiRunner key={set.id} set={set} hasKey={hasKey} usage={usage} onUsage={refresh} onDone={aiDone} />
          )}
        </>
      )}
    </div>
  );
}
