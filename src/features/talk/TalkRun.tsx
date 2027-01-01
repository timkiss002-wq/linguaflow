import { ArrowRight, Eye, EyeOff, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { shuffle } from '@/lib/hsk/session';
import { cn } from '@/lib/utils';
import { PlacePicture, type Place } from './PlacePicture';

/**
 * A conversation the learner takes part in: the other person speaks, the learner picks the reply that fits, hears it and says it
 * aloud. No score: a reply that does not fit gets a hint and another go. Keys: 1–3 pick, Enter goes on, R listens again.
 */
export interface TalkData {
  lang: 'de' | 'ko';
  place: Place;
  /** the other person: name as shown, a word about them, their looks and how high their voice is */
  who: string;
  about?: string;
  look: string;
  pitch: number;
  seed: number;
  /** `wrong`: replies that do not fit, for the learner's lines */
  lines: { me: boolean; text: string; vi: string; wrong?: string[] }[];
}

export function TalkRun({ talk, onDone }: { talk: TalkData; onDone: () => void }) {
  const { lang, lines } = talk;
  const [at, setAt] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [tried, setTried] = useState<string[]>([]);
  const [vi, setVi] = useState(false);
  const theirs = useSpeech(lang, { pitch: talk.pitch });
  const mine = useSpeech(lang);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const line = lines[at]!;
  const me = line.me;
  const waiting = me && !answered;
  const last = at === lines.length - 1;
  const shown = lines.slice(0, waiting ? at : at + 1);
  const say = (i: number) => {
    const t = lines[i]!;
    return (t.me ? mine : theirs).play(`talk:${i}`, t.text, 0.85);
  };

  useEffect(() => {
    if (!me) void say(at);
    if (!me) setTimeout(() => nextBtn.current?.focus(), 30);
    end.current?.scrollIntoView?.({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const next = () => {
    if (last) return onDone();
    setAt((x) => x + 1);
    setAnswered(false);
    setTried([]);
  };
  const options = me ? shuffle([line.text, ...line.wrong!], talk.seed * 31 + at) : [];
  const pick = (o: string) => {
    if (!waiting) return;
    if (o !== line.text) return setTried((t) => [...t, o]);
    setAnswered(true);
    void say(at);
    setTimeout(() => nextBtn.current?.focus(), 30);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const o = options[Number(e.key) - 1];
      if (waiting && o && !tried.includes(o)) pick(o);
      else if (e.key.toLowerCase() === 'r') void say(waiting ? Math.max(0, at - 1) : at);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const speaker = theirs.playingKey ? 'them' : mine.playingKey ? 'me' : null;
  const error = theirs.error ?? mine.error;
  return (
    <div className="space-y-4" data-testid="talk">
      {error && <SpeechErrorNotice error={error} language={lang} />}
      <Card className="overflow-hidden rounded-2xl p-0">
        <PlacePicture place={talk.place} who={talk.who} look={talk.look} speaker={speaker} className="h-52 sm:h-64" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Bạn nói chuyện với <b lang={lang}>{talk.who}</b>
              {talk.about && ` (${talk.about})`}
            </p>
            <Button size="sm" variant="ghost" onClick={() => setVi((v) => !v)}>
              {vi ? <EyeOff /> : <Eye />} {vi ? 'Ẩn' : 'Hiện'} nghĩa
            </Button>
          </div>
          <ul className="space-y-2" aria-live="polite">
            {shown.map((t, i) => (
              <li key={i} className={cn('flex', t.me && 'justify-end')}>
                <button type="button" onClick={() => void say(i)} className={cn('max-w-[85%] rounded-2xl border px-4 py-2 text-left hover:border-primary/50', t.me ? 'rounded-br-sm bg-accent' : 'rounded-bl-sm bg-card')} aria-label={`Nghe: ${t.text}`}>
                  <span className="flex items-center gap-2 text-lg" lang={lang}>
                    {t.text} <Volume2 className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  </span>
                  {(vi || (t.me && i === at)) && <span className="block text-sm text-muted-foreground">{t.vi}</span>}
                </button>
              </li>
            ))}
          </ul>
          {waiting && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm font-medium">Bạn trả lời thế nào?</p>
              {options.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  disabled={tried.includes(o)}
                  onClick={() => pick(o)}
                  lang={lang}
                  className="flex w-full items-center gap-3 rounded-xl border bg-card px-4 py-2.5 text-left text-lg hover:border-primary/60 hover:bg-accent disabled:line-through disabled:opacity-50"
                >
                  <span className="text-xs text-muted-foreground">{i + 1}</span> {o}
                </button>
              ))}
              {tried.length > 0 && <p className="text-sm text-muted-foreground" role="status">Câu này chưa hợp. Ý bạn cần nói: “{line.vi}”</p>}
            </div>
          )}
          {!waiting && (
            <div className="flex flex-wrap items-center justify-end gap-3" ref={end}>
              {me && <p className="mr-auto text-sm text-muted-foreground">Đọc to câu này theo rồi đi tiếp.</p>}
              <Button ref={nextBtn} onClick={next}>
                {last ? 'Luyện lại hội thoại' : 'Tiếp (Enter)'} <ArrowRight />
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
