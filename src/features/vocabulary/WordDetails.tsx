import { Plus, Trash2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSpeech } from '@/features/audio/useSpeech';
import { toUserMessage } from '@/lib/errors';
import { useUpdateWord, type VocabWord } from './api';
import { ZhGloss } from '@/features/hsk/ZhGloss';
import { FamilyGrid } from '@/features/wordforms/FamilyGrid';
import { useWordFamilyIndex } from '@/features/wordforms/api';
import { readyExample } from '@/lib/vocab/examples';
import { familyFor } from '@/lib/wordforms';

/** Context sentence + up to 5 example sentences ("Ví dụ 1–5"), editable. */
export function WordDetails({ word }: { word: VocabWord }) {
  const update = useUpdateWord();
  const speech = useSpeech(word.language as 'en' | 'zh');
  const [draft, setDraft] = useState('');
  const lang = word.language === 'zh' ? 'zh' : 'en';
  const examples = word.examples ?? [];
  // the ready-made sentence comes back while there is no other one, so it can only be deleted once another is added
  const onlyReady = word.language === 'en' && !word.context_sentence && examples.length === 1 && examples[0] === readyExample(word.term);
  const familyIndex = useWordFamilyIndex();
  const family = word.language === 'en' && familyIndex ? familyFor(familyIndex, word.term) : null;

  const saveExamples = (next: string[]) =>
    update.mutate({ id: word.id, patch: { examples: next } }, { onError: (e) => toast.error(toUserMessage(e)) });

  return (
    <div className="space-y-3 text-sm">
      {family && (
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Word family</p>
          <FamilyGrid family={family} highlight={word.term} />
        </div>
      )}
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Context</p>
        {word.context_sentence ? (
          <div className="flex items-start gap-2">
            <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label="Play context sentence" onClick={() => speech.play(`ctx:${word.id}`, word.context_sentence!, 1)}>
              <Volume2 />
            </Button>
            <p lang={lang} className={lang === 'zh' ? 'text-base' : 'pt-1'}>
              {word.context_sentence}
              {word.lesson?.title && word.source_lesson_id && (
                <Link to={`/lessons/${word.source_lesson_id}`} className="ml-2 text-xs text-primary hover:underline">
                  {word.lesson.title.split(' · ')[0]}
                </Link>
              )}
              {lang === 'zh' && <ZhGloss text={word.context_sentence} />}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground">Added manually — no source sentence.</p>
        )}
      </div>

      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Examples ({examples.length}/5)</p>
        <ol className="space-y-1">
          {examples.map((ex, i) => (
            <li key={i} className="group flex items-start gap-2">
              <span className="w-4 shrink-0 pt-1 text-right text-xs text-muted-foreground">{i + 1}</span>
              <p lang={lang} className={lang === 'zh' ? 'flex-1 text-base' : 'flex-1 pt-0.5'}>
                {ex}
                {lang === 'zh' && <ZhGloss text={ex} />}
              </p>
              {!onlyReady && (
                <Button variant="ghost" size="icon" className="size-7 opacity-60 hover:opacity-100" aria-label={`Delete example ${i + 1}`} onClick={() => saveExamples(examples.filter((_, k) => k !== i))}>
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ol>
        {examples.length < 5 && (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              saveExamples([...examples, draft.trim().slice(0, 500)]);
              setDraft('');
            }}
          >
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} lang={lang} placeholder="Add your own example sentence…" aria-label="New example sentence" maxLength={500} className="h-8" />
            <Button type="submit" size="sm" variant="outline" disabled={!draft.trim()}>
              <Plus /> Add
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
