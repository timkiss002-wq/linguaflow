import { CheckCircle2, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { GrammarSentence } from '@/lib/hsk/grammar';
import { ArrangeSentence } from './ArrangeSentence';

/** Free practice: a wrong sentence comes back at the end until it is right at once. Nothing is saved. */
export function ArrangeRound({ sentences, onExit }: { sentences: GrammarSentence[]; onExit: () => void }) {
  const [seed] = useState(() => Date.now() % 100_000);
  const [queue, setQueue] = useState(sentences);
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const sentence = queue[pos];

  if (!sentence)
    return (
      <div className="mx-auto max-w-xl space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h2 className="text-2xl font-semibold">Xong {sentences.length} câu</h2>
        <p className="text-muted-foreground">{sentences.length - missed.size} câu đúng ngay lần đầu.</p>
        <Button onClick={onExit} autoFocus>
          Về ngữ pháp
        </Button>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={(pos / queue.length) * 100} className="h-2.5 flex-1" label="Tiến độ" />
        <span className="text-xs tabular-nums text-muted-foreground">
          Câu {pos + 1}/{queue.length}
        </span>
        <Button variant="ghost" size="sm" onClick={onExit}>
          <X /> Thoát
        </Button>
      </div>
      <ArrangeSentence
        key={pos}
        sentence={sentence}
        seed={seed + pos * 17}
        badge={null}
        onChecked={(right) => {
          if (right) return;
          setMissed((m) => new Set(m).add(sentence.id));
          setQueue((q) => [...q, sentence]);
        }}
        onDone={() => setPos(pos + 1)}
      />
    </div>
  );
}
