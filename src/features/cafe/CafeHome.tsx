import '@fontsource-variable/source-serif-4';
import { ArrowRight, Check, Music, Pause, Play, Volume2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { greeting } from '@/features/hub/greeting';
import { fileUrl, nextTune } from '@/features/scenes/useConversation';
import { anotherQuestion, dayNumber, EMPTY, lightAt, PEOPLE_OF, piecesOf, questionOf, said, topicName, weatherOf, weekOf, withAnswer, type CafeQuestion, type Piece } from '@/lib/cafe';
import type { Light, Weather } from '@/lib/cafe/types';
import { cn } from '@/lib/utils';
import { CafeScene } from './CafeScene';
import { PEOPLE, type Mood } from './people';
import { useCafe, useSaveCafe } from './store';

/** One line of the day's plan on the receipt. */
export interface ReceiptLine {
  id: string;
  label: string;
  minutes: number;
  done: boolean;
  /** where the task is done; missing while it is not open */
  to?: string;
}

export interface CafeHomeProps {
  /** YYYY-MM-DD */
  date: string;
  name?: string;
  streak: number;
  lines: ReceiptLine[];
  /** the one thing to do next in the plan; `note`: what it is, when it is not one of today's lines */
  next?: { label: string; to: string; note?: string };
  /** said under the plan once everything is done */
  after?: string;
  /** tasks left from the days before; `onOwed` opens their list (#viec-con-no) */
  owed: number;
  onOwed?: () => void;
  /** set by the preview page only; the real café follows the clock and the calendar */
  light?: Light;
  weather?: Weather;
}

const WORD_MS = 85;

/** The home page: the café, its question of the day, and the plan of the day as a receipt. */
export function CafeHome({ date, name, streak, lines, next, after, owed, onOwed, light, weather }: CafeHomeProps) {
  const now = useClock();
  const store = useCafe();
  const save = useSaveCafe();
  const [extra, setExtra] = useState<CafeQuestion | null>(null);
  const q = extra ?? questionOf(store, date);
  const right = q.o[q.a]!;
  /** the option chosen on this visit */
  const [chosen, setChosen] = useState<string | null>(null);
  // answered on an earlier visit today, or on another device: the whole sentence is there again
  const before = !extra && chosen === null && Boolean(store.days[date]);
  const picked = before ? right : chosen;
  const answered = picked !== null;
  const ok = picked === right;

  const words = said(q.s).split(' ').length;
  const [typing, setTyping] = useState(!before);
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setTyping(false), words * WORD_MS + 350);
    return () => clearTimeout(t);
  }, [typing, words, q]);

  const person = PEOPLE_OF[q.who];
  const speech = useSpeech('en', { clip: q.who });
  const [reaction, setReaction] = useState<Mood | null>(null);
  useEffect(() => {
    if (!reaction) return;
    const t = setTimeout(() => setReaction(null), 4200);
    return () => clearTimeout(t);
  }, [reaction]);
  const mood: Mood = speech.playingKey ? 'talk' : (reaction ?? (typing && !answered ? 'talk' : 'calm'));

  const sheet = useRef<HTMLDivElement>(null);
  const say = useRef<HTMLParagraphElement>(null);
  const answers = useRef<HTMLDivElement>(null);
  const pick = (o: string) => {
    if (answered) return;
    const good = o === right;
    setChosen(o);
    setTyping(false);
    setReaction(good ? 'happy' : 'hmm');
    save((s) => withAnswer(s, date, q.id, good, new Date().toISOString()));
    // the explanation opens under the answers at once; a moment later, when the speaker's face has been seen, it is brought into view
    setTimeout(() => sheet.current?.scrollIntoView?.({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }), 450);
  };
  const more = () => {
    speech.stop();
    setExtra(anotherQuestion(store, date, q));
    setChosen(null);
    setReaction(null);
    setTyping(true);
    window.scrollTo?.({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    // the button that was pressed is gone: reading goes on with the new sentence
    setTimeout(() => say.current?.focus({ preventScroll: true }), 0);
  };
  // the keys 1, 2, 3 answer, as long as the answers are on the screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const o = q.o[Number(e.key) - 1];
      if (!o || answered || e.ctrlKey || e.metaKey || e.altKey || (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable))) return;
      const box = answers.current?.getBoundingClientRect();
      if (!box || box.bottom < 0 || box.top > window.innerHeight) return;
      pick(o);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const [still, setStill] = useStill();
  const [music, toggleMusic] = useMusic(speech.defaultVolume / 100, Boolean(speech.playingKey));
  const total = lines.length;
  const done = lines.filter((l) => l.done).length;
  const week = weekOf(store, date);

  return (
    <section className="cafe" data-light={light ?? lightAt(now.getHours())} data-weather={weather ?? weatherOf(date)} aria-label="Câu ngữ pháp hôm nay" data-testid="cafe">
      <CafeScene
        light={light ?? lightAt(now.getHours())}
        weather={weather ?? weatherOf(date)}
        time={[now.getHours(), now.getMinutes()]}
        speaker={q.who}
        arrival={q.id}
        mood={mood}
        part={total ? done / total : 0}
        day={dayNumber(date)}
        still={still}
      >
        <div className="cafe-knobs">
          <button type="button" onClick={toggleMusic} aria-pressed={music} title={music ? 'Tắt nhạc' : 'Bật nhạc trong quán'} aria-label={music ? 'Tắt nhạc' : 'Bật nhạc trong quán'}>
            {music ? <span className="cafe-bars" aria-hidden /> : <Music aria-hidden />}
          </button>
          <button type="button" className="is-solid" onClick={() => setStill(!still)} aria-pressed={still} title={still ? 'Cho quán chuyển động' : 'Dừng chuyển động'} aria-label={still ? 'Cho quán chuyển động' : 'Dừng chuyển động'}>
            {still ? <Play aria-hidden /> : <Pause aria-hidden />}
          </button>
        </div>
      </CafeScene>

      <Bubble key={q.id} q={q} picked={picked} ok={ok} typing={typing} title={extra ? 'Câu thêm' : 'Câu hôm nay'} say={say} />

      <div className="cafe-bar" data-answered={chosen !== null || undefined}>
        <div className="cafe-answers">
          <div ref={answers} className="cafe-sachets" role="group" aria-label="Chọn từ điền vào chỗ trống" data-n={q.o.length}>
            {q.o.map((o, i) => (
              <button key={o} type="button" className="cafe-sachet" data-i={i} data-state={!answered ? undefined : o === right ? 'right' : o === picked ? 'wrong' : 'rest'} disabled={answered} onClick={() => pick(o)} style={{ '--i': i } as CSSProperties}>
                <span className="cafe-sachet-paper">
                  <span className="cafe-sachet-n" aria-hidden>
                    {i + 1}
                  </span>
                  <span lang={o === EMPTY ? 'vi' : 'en'} className={cn('cafe-sachet-word', o === EMPTY && 'is-empty')}>
                    {o}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {speech.error && <SpeechErrorNotice error={speech.error} language="en" />}
          <div ref={sheet} className="scroll-mb-24 scroll-mt-16 lg:scroll-mb-8" aria-live="polite">
            {answered && (
              <Sheet
                key={q.id}
                q={q}
                picked={picked}
                how={before ? 'before' : ok ? 'right' : 'wrong'}
                actions={
                  <>
                    <button type="button" className="cafe-yellow" onClick={more}>
                      Câu khác <ArrowRight aria-hidden />
                    </button>
                    <button type="button" className="cafe-plain" onClick={() => void speech.play(q.id, said(q.s), 0.95)}>
                      <Volume2 aria-hidden /> Nghe {person.name} nói
                    </button>
                    <Link className="cafe-plain" to={`/grammar/${q.topic}`}>
                      Học kỹ: {topicName(q.topic)}
                    </Link>
                  </>
                }
              />
            )}
          </div>
        </div>

        <Receipt date={date} hour={now.getHours()} name={name} lines={lines} next={next} after={after} owed={owed} onOwed={onOwed} />
        <LoyaltyCard key={String(chosen !== null)} days={week} streak={streak} answered={answered} />
      </div>
      <div className="cafe-floor" aria-hidden />
    </section>
  );
}

const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** The time of the clock on the wall, every half minute. */
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** The piano of the café (the pieces of the conversations there): only when asked for, and turned down while somebody speaks. */
function useMusic(volume: number, speaking: boolean) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const level = Math.min(1, (speaking ? 0.12 : 0.42) * volume);
  useEffect(() => {
    if (el.current) el.current.volume = level;
  }, [level]);
  useEffect(() => () => el.current?.pause(), []);
  const toggle = () => {
    if (on) {
      el.current?.pause();
      setOn(false);
      return;
    }
    const a = (el.current ??= new Audio(fileUrl(nextTune())));
    a.volume = level;
    a.onended = () => {
      a.src = fileUrl(nextTune());
      a.play().catch(() => setOn(false));
    };
    a.play().then(
      () => setOn(true),
      () => setOn(false),
    );
  };
  return [on, toggle] as const;
}

/** "Dừng chuyển động" is remembered on this device. */
function useStill() {
  const [still, set] = useState(() => {
    try {
      return localStorage.getItem('cafe:still') === '1';
    } catch {
      return false;
    }
  });
  const save = useCallback((v: boolean) => {
    set(v);
    try {
      localStorage.setItem('cafe:still', v ? '1' : '0');
    } catch {
      /* private mode: this visit only */
    }
  }, []);
  return [still, save] as const;
}

/* ---------- what is said ---------- */

function Bubble({ q, picked, ok, typing, title, say }: { q: CafeQuestion; picked: string | null; ok: boolean; typing: boolean; title: string; say: RefObject<HTMLParagraphElement> }) {
  const person = PEOPLE_OF[q.who];
  const [meaning, setMeaning] = useState(false);
  const answered = picked !== null;
  let n = 0;
  // one word after the other, while the person speaks
  const words = (text: string): ReactNode =>
    text.split(/(\s+)/).map((w, i) =>
      /^\s*$/.test(w) ? (
        w
      ) : (
        <span key={i} className={cn(typing && 'cafe-word')} style={typing ? { animationDelay: `${n++ * WORD_MS}ms` } : undefined}>
          {w}
        </span>
      ),
    );
  const show = (p: Piece, key?: number) =>
    p.t === 'clue' ? (
      <mark key={key} className="cafe-clue" data-on={answered || undefined}>
        {words(p.v)}
      </mark>
    ) : (
      <span key={key}>{words(p.v)}</span>
    );
  const pieces = piecesOf(q.s);
  const gap = pieces.findIndex((p) => p.t === 'gap');
  // a comma or full stop right after the gap never goes to the next line on its own
  const behind = pieces[gap + 1];
  const mark = /^[^\s\w]*/.exec(behind?.v ?? '')![0];
  const rest = behind ? [{ ...behind, v: behind.v.slice(mark.length) }, ...pieces.slice(gap + 2)] : [];
  return (
    <div className={cn('cafe-bubble', said(q.s).length > 76 && 'is-long')} data-state={!answered ? 'ask' : ok ? 'right' : 'wrong'} data-testid="cafe-bubble" data-q={q.id}>
      <p className="cafe-who">
        <span>
          <b>{person.name}</b>, {person.about}
        </span>
        <span className="cafe-when">{title}</span>
      </p>
      <p ref={say} tabIndex={-1} className="cafe-say" lang="en">
        {pieces.slice(0, gap).map(show)}
        <span className="whitespace-nowrap">
          <span className="cafe-gap" data-filled={answered || undefined}>
            {answered ? q.o[q.a] : <span className="sr-only">chỗ trống</span>}
          </span>
          {behind && mark && show({ ...behind, v: mark })}
        </span>
        {rest.map(show)}
      </p>
      {answered ? (
        <p className="cafe-vi">{q.vi ?? topicName(q.topic)}</p>
      ) : (
        q.vi &&
        (meaning ? (
          <p className="cafe-vi">{q.vi}</p>
        ) : (
          <button type="button" className="cafe-meaning" onClick={() => setMeaning(true)}>
            Xem nghĩa
          </button>
        ))
      )}
      <svg className="cafe-beak" viewBox="0 0 60 44" aria-hidden>
        <path d="M0 2C20 10 38 24 58 42C36 38 16 34 0 32Z" fill="#fff" />
      </svg>
    </div>
  );
}

/** The whole sentence, its gap filled and the clue marked. */
function Solved({ q }: { q: CafeQuestion }) {
  return piecesOf(q.s).map((p, i) =>
    p.t === 'gap' ? (
      <b key={i} className="cafe-filled">
        {p.v}
      </b>
    ) : p.t === 'clue' ? (
      <mark key={i} className="cafe-clue" data-on>
        {p.v}
      </mark>
    ) : (
      p.v
    ),
  );
}

/* ---------- the explanation ---------- */

/**
 * `how`: wrong → everything at once; right → the reason, the two other options folded away; before → answered on an earlier visit
 * today, so only the rule, and the rest on demand.
 */
function Sheet({ q, picked, how, actions }: { q: CafeQuestion; picked: string; how: 'wrong' | 'right' | 'before'; actions: ReactNode }) {
  const right = q.o[q.a]!;
  const person = PEOPLE_OF[q.who];
  const others = Object.entries(q.no).sort(([a]) => (a === picked ? -1 : 1));
  const row = (o: string, why: ReactNode) => (
    <div key={o} className="cafe-row" data-good={o === right || undefined}>
      <dt lang={o === EMPTY ? 'vi' : 'en'}>
        {o === right ? <Check role="img" aria-label="Đúng" /> : <X role="img" aria-label="Sai" />}
        <span>{o}</span>
      </dt>
      <dd>{why}</dd>
    </div>
  );
  const notes = (
    <div className="cafe-notes">
      <div>
        <h3>Công thức</h3>
        <ul>
          {q.forms.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Câu tương tự</h3>
        <p lang="en" className="cafe-more">
          {q.more[0]}
        </p>
        <p>{q.more[1]}</p>
      </div>
    </div>
  );
  return (
    <div className="cafe-sheet" data-testid="cafe-sheet" data-how={how}>
      {how !== 'before' && (
        <>
          <p className="cafe-verdict" data-ok={how === 'right' || undefined}>
            <span lang="en">{how === 'right' ? person.right : person.wrong}</span> {how === 'right' ? 'Đúng rồi.' : `Câu này cần “${right}”.`}
          </p>
          <p className="cafe-solved" lang="en">
            <Solved q={q} />
          </p>
        </>
      )}
      {q.key && <h2>{q.key}</h2>}
      {how === 'wrong' && (
        <dl>
          {q.no[picked] &&
            row(
              picked,
              <>
                <b>Bạn chọn.</b> {q.no[picked]}
              </>,
            )}
          {row(right, q.why)}
          {others.filter(([o]) => o !== picked).map(([o, why]) => row(o, why))}
        </dl>
      )}
      {how === 'right' && (
        <>
          <dl>{row(right, q.why)}</dl>
          {others.length > 0 && (
            <details className="cafe-others">
              <summary>Vì sao không phải {others.map(([o]) => `“${o}”`).join(' hay ')}?</summary>
              <dl>{others.map(([o, why]) => row(o, why))}</dl>
            </details>
          )}
        </>
      )}
      {how === 'before' ? (
        <details className="cafe-others">
          <summary>Xem lại giải thích</summary>
          <dl>
            {row(right, q.why)}
            {others.map(([o, why]) => row(o, why))}
          </dl>
          {notes}
        </details>
      ) : (
        notes
      )}
      <div className="cafe-actions">{actions}</div>
      {how === 'wrong' && <p className="cafe-again">Từ hôm sau, câu này sẽ quay lại khi bạn bấm Câu khác.</p>}
    </div>
  );
}

/* ---------- the week, stamped on the card of a regular ---------- */

const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
function LoyaltyCard({ days, streak, answered }: { days: ReturnType<typeof weekOf>; streak: number; answered: boolean }) {
  return (
    <section className="cafe-card" aria-label="Câu ngữ pháp trong tuần">
      <p className="cafe-card-top">
        <b>Thẻ khách quen</b>
        {streak > 1 && <span>{streak} ngày liền</span>}
      </p>
      <ol>
        {days.map((d, i) => {
          const met = d.q && d.ok !== undefined;
          const P = met && PEOPLE[d.q!.who];
          const label = `${DAYS[i]}: ${met ? `${PEOPLE_OF[d.q!.who].name}, ${d.ok ? 'đúng ngay' : 'sai lần đầu'}` : d.state === 'today' ? 'câu hôm nay, chưa trả lời' : d.state === 'ahead' ? 'chưa tới' : 'không trả lời'}`;
          return (
            <li key={d.date} data-state={d.state} data-ok={met ? String(d.ok) : undefined} title={met ? said(d.q!.s) : undefined}>
              <span className="cafe-face" role="img" aria-label={label}>
                {P ? (
                  <svg viewBox="-82 -190 164 164" aria-hidden>
                    <P mood={d.ok ? 'happy' : 'calm'} />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden className="cafe-cup">
                    <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5ZM16 10.500h1.500a2.200 2.200 0 0 1 0 4.400H16" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              {d.ok && <Check className="cafe-tick" aria-hidden />}
              <span aria-hidden>{DAYS[i]}</span>
            </li>
          );
        })}
      </ol>
      <p>{answered ? 'Mai có người khác nói câu mới.' : 'Mỗi ngày một người nói một câu mới.'}</p>
    </section>
  );
}

/* ---------- the plan of the day ---------- */

function Receipt({ date, hour, name, lines, next, after, owed, onOwed }: Pick<CafeHomeProps, 'date' | 'name' | 'lines' | 'next' | 'after' | 'owed' | 'onOwed'> & { hour: number }) {
  const left = lines.filter((l) => !l.done).reduce((n, l) => n + l.minutes, 0);
  const over = lines.length > 0 && lines.every((l) => l.done);
  const day = new Date(`${date}T00:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });
  return (
    <aside className="cafe-receipt" aria-label="Việc hôm nay" data-testid="cafe-receipt">
      <svg className="cafe-clip" viewBox="0 0 60 34" aria-hidden>
        <path d="M6 14h48l4 18H2Z" fill="#d6a53f" />
        <path d="M6 14h48l1.400 6H4.600Z" fill="#f0c763" />
        <path d="M22 14C18 5 25 2.500 30 2.500C35 2.500 42 5 38 14" stroke="#b98a2c" strokeWidth="4" fill="none" />
      </svg>
      <div className="cafe-receipt-paper">
        <h1>{name ? `${greeting(hour)}, ${name}` : greeting(hour)}</h1>
        <p className="cafe-receipt-day">{day}</p>
        <ul>
          {lines.map((l) => {
            const body = (
              <>
                <span>{l.label}</span>
                <span className="tabular-nums">{l.minutes} phút</span>
              </>
            );
            return (
              <li key={l.id} data-done={l.done || undefined} data-next={(next && !l.done && l.to === next.to) || undefined}>
                {l.to ? <Link to={l.to}>{body}</Link> : <span className="cafe-line">{body}</span>}
                {l.done && <span className="sr-only">đã xong</span>}
              </li>
            );
          })}
        </ul>
        <p className="cafe-total">
          <span>{over ? 'Xong hết' : 'Còn lại'}</span>
          <span className="tabular-nums">{over ? `${lines.reduce((n, l) => n + l.minutes, 0)} phút` : `${left} phút`}</span>
        </p>
        {owed > 0 && (
          <a className="cafe-owed" href="#viec-con-no" onClick={onOwed}>
            Còn nợ {owed} việc từ hôm trước
          </a>
        )}
        {next ? (
          <>
            {next.note && <p className="cafe-after">{next.note}</p>}
            <Link to={next.to} className="cafe-yellow" data-testid="next-task">
              {next.label} <ArrowRight aria-hidden />
            </Link>
          </>
        ) : (
          <p className="cafe-after">{after ?? 'Nghỉ ngơi đi, mai gặp lại.'}</p>
        )}
        {over && (
          <span className="cafe-stamp" aria-hidden>
            Đã xong
          </span>
        )}
      </div>
    </aside>
  );
}
