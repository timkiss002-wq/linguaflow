import { BookA, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { PageBanner } from '@/features/hub/Hub';
import { Card } from '@/components/ui/card';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useKoCards } from '@/features/ko/api';
import { block, LESSONS, lessonItems } from '@/lib/ko/hangul';
import { cn } from '@/lib/utils';

const LEADS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'];
const VOWELS = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅔ', 'ㅒ', 'ㅖ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'];
const TAILS = ['', 'ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'];

/** Hangul reference: every letter with its sound for a Vietnamese speaker, and a block builder to try combinations. */
export default function KoAlphabetPage() {
  const speech = useSpeech('ko');
  const cards = useKoCards();
  const learnt = new Set((cards.data ?? []).map((c) => c.word_id));
  const [lead, setLead] = useState('ㅎ');
  const [vowel, setVowel] = useState('ㅏ');
  const [tail, setTail] = useState('ㄴ');
  const say = (t: string) => void speech.play(`a:${t}`, t, 0.8);
  const built = block(lead, vowel, tail);

  return (
    <div className="space-y-6">
      <PageBanner icon={BookA} tone="sky" title="Bảng chữ cái Hangul" description="Bấm vào một chữ để nghe. Chữ có chấm xanh là chữ bạn đã học." />
      {speech.error && <SpeechErrorNotice error={speech.error} language="ko" />}

      <Card className="space-y-4 p-6" data-testid="ko-builder">
        <div>
          <h2 className="font-semibold">Ghép khối âm tiết</h2>
          <p className="text-sm text-muted-foreground">Mỗi khối = phụ âm đầu + nguyên âm (+ phụ âm cuối). Nguyên âm dọc đứng bên phải phụ âm, nguyên âm ngang đứng bên dưới.</p>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <button type="button" onClick={() => say(built)} className="flex size-32 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-primary bg-card hover:bg-accent" aria-label={`Nghe ${built}`}>
            <span className="text-6xl font-bold" lang="ko">
              {built}
            </span>
            <Volume2 className="mt-1 size-4 text-muted-foreground" />
          </button>
          <div className="min-w-0 flex-1 space-y-2">
            {[
              { label: 'Phụ âm đầu', list: LEADS, value: lead, set: setLead },
              { label: 'Nguyên âm', list: VOWELS, value: vowel, set: setVowel },
              { label: 'Phụ âm cuối', list: TAILS, value: tail, set: setTail },
            ].map((g) => (
              <div key={g.label} className="flex flex-wrap items-center gap-1">
                <span className="w-24 shrink-0 text-xs text-muted-foreground">{g.label}</span>
                {g.list.map((j) => (
                  <button key={j || 'none'} type="button" onClick={() => g.set(j)} className={cn('h-8 min-w-8 rounded-md border px-1.5 text-base', g.value === j ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')} lang="ko">
                    {j || '—'}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {LESSONS.map((l) => (
        <section key={l.n} className="space-y-2">
          <div>
            <h2 className="font-semibold">
              Bài {l.n}: {l.title}
            </h2>
            <p className="text-sm text-muted-foreground">{l.intro}</p>
          </div>
          <div className={cn('grid gap-2', l.n === 8 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5')}>
            {lessonItems(l.n).map((i) => (
              <button key={i.id} type="button" onClick={() => say(i.say)} className="relative flex items-center gap-3 rounded-xl border bg-card p-3 text-left hover:border-primary/50 hover:bg-accent/40">
                {learnt.has(i.id) && <span className="absolute right-2 top-2 size-2 rounded-full bg-success" title="Đã học" />}
                <span className="shrink-0 text-4xl font-semibold" lang="ko">
                  {i.text}
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{i.kind === 'word' ? i.meaning : i.rom}</span>
                  <span className="block text-xs text-muted-foreground">{i.kind === 'word' ? `${i.rom} · ${i.vi}` : i.vi}</span>
                </span>
                <Volume2 className="ml-auto size-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
