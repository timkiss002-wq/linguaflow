import { Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { pointById, type Scene, type Turn } from '@/lib/grammar-ways';

/** Only the sentence of an answer that holds the grammar, with that part in bold. */
function sentenceAround(t: Turn) {
  const before = /[^.!?。！？]*$/.exec(t.before)![0].trimStart();
  const after = /^[^.!?。！？]*[.!?。！？]?/.exec(t.after)![0];
  return { before, after };
}

/**
 * What to keep from a conversation: the grammar that was used, the sentence patterns and the phrases. The points of `slips`
 * come first with a quiet mark; there are no numbers.
 */
export function SceneSummary({ scene, slips, onPlay }: { scene: Scene; slips: string[]; onPlay: (text: string) => void }) {
  const lang = scene.lang ?? 'en';
  const turns = [...scene.turns].sort((a, b) => Number(slips.includes(b.point)) - Number(slips.includes(a.point)));
  return (
    <div className="space-y-7">
      <Block title="Ngữ pháp vừa dùng">
        <ul className="divide-y rounded-xl border">
          {turns.map((t) => {
            const point = t.name ? { name: t.name, rule: t.rule } : pointById(t.point)!;
            const { before, after } = sentenceAround(t);
            return (
              <li key={t.point} className="space-y-1 px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {point.name}
                  {slips.includes(t.point) && <Badge variant="warning">Nên xem lại</Badge>}
                </p>
                <p lang={lang} className={cn((lang === 'zh' || lang === 'ko') && 'text-lg')}>
                  {before}
                  <b className="font-semibold text-primary">{t.right}</b>
                  {after}
                </p>
                <p className="text-sm text-muted-foreground">{point.rule}</p>
              </li>
            );
          })}
        </ul>
      </Block>

      <Block title="Cấu trúc hay để dùng khi nói">
        <ul className="grid gap-3 md:grid-cols-2">
          {scene.patterns.map((p) => (
            <li key={p.form} className="space-y-2 rounded-xl border p-4">
              <div>
                <p className="font-semibold text-primary">{p.form}</p>
                <p className="text-sm text-muted-foreground">{p.use}</p>
              </div>
              {[p.said, p.more].map((text, i) => (
                <div key={text} className="flex items-start justify-between gap-2 text-sm">
                  <p>
                    <span className="text-muted-foreground">{i ? 'Dùng cho chủ đề khác: ' : 'Trong đoạn vừa rồi: '}</span>
                    <span lang={lang}>{text[0]!.toUpperCase() + text.slice(1)}</span>
                    {p.morePy && <span className="block text-xs text-muted-foreground">{i ? p.morePy : p.saidPy}</span>}
                  </p>
                  <Button size="icon" variant="ghost" className="-my-2 shrink-0" onClick={() => onPlay(text)} aria-label={`Nghe: ${text}`}>
                    <Volume2 />
                  </Button>
                </div>
              ))}
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Cụm từ mang theo khi nói">
        <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {scene.turns.flatMap((t) => t.phrases).map(([en, m]) => (
            <li key={en}>
              <b lang={lang}>{en}</b> <span className="text-muted-foreground">· {m}</span>
            </li>
          ))}
        </ul>
      </Block>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
