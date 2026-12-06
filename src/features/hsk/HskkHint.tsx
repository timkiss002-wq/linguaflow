import type { HskkPrompt } from '@/lib/hsk/hskk';
import { Annotated } from './Annotated';

/** The plan for answering a prompt: steps with sentence frames, ideas, and words from the learner's sheet. */
export function HskkHint({ prompt }: { prompt: HskkPrompt }) {
  return (
    <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Cách triển khai</h3>
        <ol className="space-y-2.5">
          {prompt.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>
              <span>
                <span className="block text-sm text-muted-foreground">{s.vi}</span>
                <span className="block text-lg" lang="zh">
                  <Annotated text={s.zh} notes={s.notes} />
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Ý tưởng</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {prompt.ideas.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Từ nên dùng</h3>
          <div className="flex flex-wrap gap-1.5">
            {prompt.words.map((w) => (
              <span key={w.hz} className="rounded-lg border bg-card px-2 py-1 text-sm" title={`${w.py} — ${w.vi}`}>
                <span className="text-base" lang="zh">
                  {w.hz}
                </span>{' '}
                <span className="text-xs text-muted-foreground">{w.vi}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
