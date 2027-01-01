import { ArrowRight, Languages, Music, Play, SkipForward, Turtle, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { swapOf } from '@/features/grammar-ways/Parts';
import { Button } from '@/components/ui/button';
import { answerOf, type Scene, type Turn } from '@/lib/grammar-ways';
import { cn } from '@/lib/utils';
import { PlacePicture } from '@/features/talk/PlacePicture';
import { SceneSummary } from './SceneSummary';
import { useConversation } from './useConversation';

/** choose: pick the words of your answer · repeat: hear it and say it aloud */
type Stage = 'start' | 'choose' | 'repeat' | 'end';

/**
 * Way 3: a conversation in a place. The other person speaks, the learner picks how to say the idea, hears the whole answer and
 * says it aloud (nothing is recorded). No score and no "wrong": after a slip the other person says it back the right way and
 * the talk goes on. `done`: how many answers were given on an earlier visit today.
 */
export function SceneRun({ scene, date, done, onFirst, onDone }: { scene: Scene; date: string; done: number; onFirst: (index: number, right: boolean) => void; onDone: () => void }) {
  const [pos, setPos] = useState(done);
  const [stage, setStage] = useState<Stage>('start');
  const [slip, setSlip] = useState(false);
  const [vi, setVi] = useState(false);
  const [py, setPy] = useState(false);
  const lang = scene.lang ?? 'en';
  const sound = useConversation(scene);
  const turn = scene.turns[pos] as Turn | undefined;
  const last = useRef<HTMLDivElement | null>(null);
  const options = turn ? (swapOf(`${scene.id}${pos}`, date) ? [turn.wrong, turn.right] : [turn.right, turn.wrong]) : [];

  const begin = () => {
    sound.enter();
    if (!turn) return finish();
    setStage('choose');
    void sound.say('them', turn.say);
  };
  const choose = async (text: string) => {
    if (stage !== 'choose' || !turn) return;
    const right = text === turn.right;
    onFirst(pos, right);
    setSlip(!right);
    setStage('repeat');
    // after a slip the other person answers with the right words in them; a newer sound (next, replay) ends this
    if ((await sound.say('me', answerOf(turn))) && !right) void sound.say('them', turn.recast);
  };
  const finish = () => {
    setStage('end');
    void sound.say('them', scene.end);
  };
  const next = () => {
    setSlip(false);
    const following = scene.turns[pos + 1];
    setPos(pos + 1);
    if (!following) return finish();
    setStage('choose');
    void sound.say('them', following.say);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = '12'.indexOf(e.key);
      if (stage === 'choose' && k >= 0 && !e.repeat) void choose(options[k]!);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    if (stage !== 'start') last.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [pos, stage]);

  if (stage === 'start')
    return (
      <section className="overflow-hidden rounded-2xl border bg-card shadow-soft">
        <PlacePicture place={scene.place} who={scene.who} look={scene.look ?? scene.who} speaker={null} className="h-[46vh]" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold">{scene.title}</h2>
            <p className="mt-1 text-muted-foreground">{scene.intro}</p>
            <p className="mt-2 text-sm text-muted-foreground">Nghe {scene.who} nói, chọn cách trả lời, rồi nói theo thành tiếng. Không chấm điểm, không thu âm.</p>
          </div>
          <Button size="lg" onClick={begin} autoFocus>
            <Play /> {done ? 'Trò chuyện tiếp' : 'Bắt đầu trò chuyện'}
          </Button>
        </div>
      </section>
    );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="space-y-2 lg:sticky lg:top-20">
        <PlacePicture place={scene.place} who={scene.who} look={scene.look ?? scene.who} speaker={sound.speaker} className="rounded-2xl border shadow-soft" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{scene.title}</p>
          <div className="flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => setVi((v) => !v)} aria-pressed={vi}>
              <Languages /> {vi ? 'Ẩn nghĩa' : 'Hiện nghĩa'}
            </Button>
            {lang === 'zh' && (
              <Button size="sm" variant="ghost" onClick={() => setPy((v) => !v)} aria-pressed={py}>
                <span aria-hidden className="text-xs font-bold">ā</span> {py ? 'Ẩn pinyin' : 'Hiện pinyin'}
              </Button>
            )}
            {sound.hasMusic && (
              <Button size="sm" variant="ghost" onClick={() => sound.toggle('music')} aria-pressed={sound.on.music} className={cn(!sound.on.music && 'text-muted-foreground line-through')}>
                <Music /> Piano
              </Button>
            )}
            {sound.hasMusic && sound.on.music && (
              <Button size="sm" variant="ghost" onClick={sound.skipTune}>
                <SkipForward /> Đổi bản
              </Button>
            )}
            {sound.hasNoise && (
              <Button size="sm" variant="ghost" onClick={() => sound.toggle('noise')} aria-pressed={sound.on.noise}>
                {sound.on.noise ? <Volume2 /> : <VolumeX />} Tiếng nền
              </Button>
            )}
          </div>
        </div>
        {sound.silent && <p className="text-xs text-muted-foreground">Máy này chưa phát được giọng tiếng {{ en: 'Anh', zh: 'Trung', ko: 'Hàn', de: 'Đức' }[lang]}, nên bạn đọc chữ nhé.</p>}
      </div>

      <div className="space-y-4">
        {scene.turns.slice(0, pos).map((t, i) => (
          <div key={i} className="space-y-2.5 opacity-60">
            <Theirs lang={lang} who={scene.who} text={t.say} py={py ? t.sayPy : undefined} vi={vi ? t.sayVi : undefined} />
            <Mine lang={lang} turn={t} py={py} vi={vi} />
          </div>
        ))}
        <div ref={last} className="scroll-mb-6 space-y-4">
          {stage === 'end' || !turn ? (
            <>
              <Theirs lang={lang} who={scene.who} text={scene.end} py={py ? scene.endPy : undefined} vi={vi ? scene.endVi : undefined} onPlay={() => void sound.say('them', scene.end)} />
              <div className="flex justify-end">
                <Button onClick={onDone} autoFocus>
                  Tạm biệt {scene.who} <ArrowRight />
                </Button>
              </div>
            </>
          ) : (
            <>
              <Theirs lang={lang} who={scene.who} text={turn.say} py={py ? turn.sayPy : undefined} vi={vi ? turn.sayVi : undefined} onPlay={() => void sound.say('them', turn.say)} />
              {stage === 'choose' ? (
                <div className="space-y-3 rounded-2xl border border-primary/30 bg-card p-4 shadow-soft">
                  <p className="text-sm">
                    <span className="font-semibold">Bạn muốn nói:</span> <span className="text-muted-foreground">{turn.vi}</span>
                  </p>
                  <p className={cn('leading-relaxed', big(lang) ? 'text-xl' : 'text-lg')} lang={lang}>
                    {turn.before}
                    <span className="mx-1 inline-block w-24 border-b-2 border-dashed border-primary/60" aria-label="phần cần chọn" />
                    {turn.after}
                  </p>
                  <div className="grid gap-2" role="group" aria-label="Chọn cách nói">
                    {options.map((o, k) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => void choose(o)}
                        className="flex min-h-12 items-center gap-3 rounded-xl border bg-background px-4 py-2 text-left font-medium hover:border-primary/50 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">{k + 1}</span>
                        <span lang={lang} className={cn(big(lang) && 'text-lg')}>{o}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {slip && <p className="text-right text-sm text-muted-foreground">Người bản xứ thường nói thế này:</p>}
                  <Mine lang={lang} turn={turn} py={py} vi={vi} now />
                  {slip && <Theirs lang={lang} who={scene.who} text={turn.recast} py={py ? turn.recastPy : undefined} onPlay={() => void sound.say('them', turn.recast)} />}
                  <ul className="flex flex-wrap justify-end gap-2 text-sm">
                    {turn.phrases.map(([en, m]) => (
                      <li key={en} className="rounded-full bg-warm-soft px-3 py-1 text-warm-foreground">
                        <b lang={lang}>{en}</b> · {m}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button variant="ghost" onClick={() => void sound.say('me', answerOf(turn))}>
                      <Volume2 /> Nghe lại
                    </Button>
                    <Button variant="ghost" onClick={() => void sound.say('me', answerOf(turn), true)}>
                      <Turtle /> Nghe chậm
                    </Button>
                    <Button onClick={next} autoFocus>
                      Mình nói theo rồi <ArrowRight />
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

type Lang = 'en' | 'zh' | 'ko' | 'de';
/** these scripts need a larger size to read well */
const big = (l: Lang) => l === 'zh' || l === 'ko';

function Theirs({ lang, who, text, py, vi, onPlay }: { lang: Lang; who: string; text: string; py?: string; vi?: string; onPlay?: () => void }) {
  return (
    <div className="flex items-end gap-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground" aria-label={who}>
        {lang === 'zh' ? who.at(who.endsWith('老师') || who.endsWith('大夫') ? 0 : -1) : who[0]}
      </span>
      <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-4 py-2.5">
        <p lang={lang} className={cn(big(lang) && 'text-lg')}>
          {text}
        </p>
        {py && <p className="text-sm text-muted-foreground">{py}</p>}
        {vi && <p className="mt-1 text-sm text-muted-foreground">{vi}</p>}
      </div>
      {onPlay && (
        <Button size="icon" variant="ghost" onClick={onPlay} aria-label={`Nghe lại ${who}`}>
          <Volume2 />
        </Button>
      )}
    </div>
  );
}

function Mine({ lang, turn, py, vi, now }: { lang: Lang; turn: Turn; py: boolean; vi: boolean; now?: boolean }) {
  return (
    <div className={cn('ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-sm border border-primary/20 bg-accent px-4 py-2.5', now && 'text-lg leading-relaxed')}>
      <p lang={lang} className={cn(big(lang) && 'text-xl')}>
        {turn.before}
        <b className="font-semibold text-primary">{turn.right}</b>
        {turn.after}
      </p>
      {py && turn.py && <p className="text-sm text-muted-foreground">{turn.py}</p>}
      {vi && <p className="mt-1 text-sm text-muted-foreground">{turn.vi}</p>}
    </div>
  );
}

/** After the talk: the whole of it to hear again, then what to keep from it. No numbers. */
export function SceneEnd({ scene, slips, title, kept = true }: { scene: Scene; slips: string[]; title?: string; kept?: boolean }) {
  const sound = useConversation(scene);
  const run = useRef(0);
  const [playing, setPlaying] = useState(false);
  const playAll = async () => {
    const id = ++run.current;
    setPlaying(true);
    for (const t of scene.turns)
      for (const [who, text] of [
        ['them', t.say],
        ['me', answerOf(t)],
      ] as const)
        if (id !== run.current || !(await sound.say(who, text))) return void (id === run.current && setPlaying(false));
    await sound.say('them', scene.end);
    if (id === run.current) setPlaying(false);
  };
  const stop = () => {
    run.current++;
    sound.hush();
    setPlaying(false);
  };
  useEffect(() => {
    // the talk ends far down the page; its summary starts at the top
    try {
      window.scrollTo(0, 0);
    } catch {
      /* not in tests */
    }
    return () => void run.current++;
  }, []);
  return (
    <div className="space-y-7">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center">
        <PlacePicture place={scene.place} who={scene.who} look={scene.look ?? scene.who} speaker={sound.speaker} className="rounded-xl border" />
        <div className="space-y-3">
          <p className="text-lg font-semibold">{title ?? `Bạn vừa trò chuyện xong với ${scene.who}`}</p>
          <p className="text-sm text-muted-foreground">{slips.length && kept ? 'Vài cách nói sẽ quay lại trong những bài sau để bạn quen hơn.' : 'Nghe lại cả đoạn một lần cho nhớ nhé.'}</p>
          <Button variant="outline" onClick={() => (playing ? stop() : void playAll())}>
            {playing ? <VolumeX /> : <Play />} {playing ? 'Dừng' : 'Nghe lại cả đoạn'}
          </Button>
        </div>
      </div>
      <SceneSummary scene={scene} slips={slips} onPlay={(text) => (stop(), void sound.say('me', text))} />
    </div>
  );
}
