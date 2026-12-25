import { Lightbulb, Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { usable, type GrammarPoint } from '@/lib/hsk/grammar';

/** What to mind about the word order of a point. */
export function PointNote({ point }: { point: GrammarPoint }) {
  return (
    <p className="flex gap-1.5 text-sm">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <span>{point.note}</span>
    </p>
  );
}

/** A grammar point: the pattern, how it is used, the word order to mind and examples made of learnt words. */
export function PointLesson({ point, learnt, children }: { point: GrammarPoint; learnt: Set<string>; children?: ReactNode }) {
  const speech = useSpeech('zh');
  const examples = point.examples.filter((e) => usable(e, learnt));
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-soft" data-testid="point-lesson" data-point={point.id}>
      <div className="border-b bg-accent px-5 py-5 text-center text-accent-foreground">
        <h2 className="text-lg font-bold">{point.title}</h2>
        <p className="mt-1 text-xl font-semibold" lang="zh">
          {point.pattern}
        </p>
      </div>
      <div className="space-y-4 p-5 sm:p-6">
        <p>{point.explain}</p>
        <PointNote point={point} />
        {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}
        {examples.length > 0 && (
          <ul className="space-y-3" aria-label="Ví dụ">
            {examples.map((e) => (
              <li key={e.zh} className="rounded-xl bg-muted/50 px-4 py-3">
                <p className="text-xl" lang="zh">
                  {e.zh}
                  <button type="button" className="ml-1.5 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => void speech.play(`gx:${e.zh}`, e.zh, 0.85)} aria-label="Nghe câu">
                    <Volume2 className="size-4" />
                  </button>
                </p>
                <p className="text-sm text-muted-foreground">{e.py}</p>
                <p className="text-sm">{e.vi}</p>
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </section>
  );
}
