import { Volume2 } from 'lucide-react';
import { useSpeech } from '@/features/audio/useSpeech';
import type { SoundLesson } from '@/lib/de/sounds';

export function SoundCards({ lesson }: { lesson: SoundLesson }) {
  const speech = useSpeech('de');
  return (
    <>
      <p className="text-sm text-muted-foreground">{lesson.intro}</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {lesson.items.map((i) => (
          <li key={i.id} className="rounded-xl border bg-card p-3">
            <p className="text-xl font-bold" lang="de">
              {i.text}
            </p>
            <p className="min-h-10 text-sm text-muted-foreground">{i.how}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {i.words.map((w) => (
                <button key={w.de} type="button" onClick={() => void speech.play(`s:${w.de}`, w.de, 0.8)} className="flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-sm hover:bg-accent" aria-label={`Nghe ${w.de}`}>
                  <Volume2 className="size-3.5 text-muted-foreground" aria-hidden /> <b lang="de">{w.de}</b> {w.vi}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
