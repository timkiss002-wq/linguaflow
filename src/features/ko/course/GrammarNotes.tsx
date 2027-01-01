import { Volume2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { KoLesson } from '@/lib/ko/course';

export function GrammarNotes({ lesson, say }: { lesson: KoLesson; say: (t: string) => void }) {
  return (
    <div className="space-y-3">
      {lesson.grammar.map((g) => (
        <Card key={g.pattern} className="space-y-3 p-5">
          <h2 className="text-xl font-semibold" lang="ko">
            {g.pattern}
          </h2>
          <p className="text-sm leading-relaxed">{g.explain}</p>
          <ul className="space-y-2">
            {g.examples.map((e) => (
              <li key={e.ko} className="flex items-start gap-2">
                <button type="button" onClick={() => say(e.ko)} className="mt-1 text-muted-foreground hover:text-primary" aria-label="Nghe câu">
                  <Volume2 className="size-4" />
                </button>
                <span>
                  <span className="block text-lg" lang="ko">
                    {e.ko}
                  </span>
                  <span className="block text-sm text-muted-foreground">{e.vi}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
