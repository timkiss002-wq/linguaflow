import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Light, SpeakerId, Weather } from '@/lib/cafe/types';
import { PEOPLE, type Mood } from './people';
import { Layer, Touch } from './stage';
import { Street } from './Street';
import { Cat, Clock, Hearts, Counter, CakeStand, Daisies, Frame, Lamp, Machine, Phin, Room, SillPlants, Steam } from './things';
import './cafe.css';

export interface CafeSceneProps {
  light: Light;
  weather: Weather;
  /** hours and minutes on the wall clock */
  time: [number, number];
  speaker: SpeakerId;
  /** changes when somebody new sits down */
  arrival?: string;
  mood: Mood;
  /** how much of the day's plan is done, 0–1: the coffee in the glass */
  part: number;
  /** a number that changes every day: cake, flowers */
  day: number;
  still?: boolean;
  children?: ReactNode;
}

/** The café on the corner. What is said and asked lies on top of it (`children`). */
export function CafeScene({ light, weather, time, speaker, arrival = speaker, mood, part, day, still, children }: CafeSceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [stroked, setStroked] = useState(false);
  const Person = PEOPLE[speaker];

  // eyes and depth follow the pointer
  useEffect(() => {
    const el = stage.current;
    if (!el || still || !window.matchMedia?.('(prefers-reduced-motion: no-preference) and (pointer: fine)').matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0) return;
        el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        el.style.setProperty('--py', Math.max(-1, Math.min(1.4, ((e.clientY - r.top) / r.height) * 2 - 1)).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, [still]);

  // nothing moves while the café is out of sight
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!stage.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting));
    io.observe(stage.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!stroked) return;
    const t = setTimeout(() => setStroked(false), 2600);
    return () => clearTimeout(t);
  }, [stroked]);

  return (
    <div ref={stage} className="cafe-stage" data-still={still || away || undefined} data-testid="cafe-scene">
      <Room />
      <Street light={light} weather={weather} />
      <Frame />
      <SillPlants />
      <Cat awake={stroked || mood === 'happy'} />
      <Lamp x={856} drop={30} delay={0} />
      <Lamp x={1058} drop={18} delay={-3.5} />
      <Clock hour={time[0]} minute={time[1]} />
      <Machine />
      <Steam x={338} y={474} size={0.72} delay={-1.2} />
      <Layer key={arrival} box={[740, 150, 380, 400]} depth={3} className="cafe-person">
        <g transform="translate(930 338) scale(.98)">
          <Person mood={mood} />
        </g>
      </Layer>
      <Counter />
      <CakeStand kind={day} />
      <Phin part={part} />
      <Steam x={644} y={392} size={0.6} delay={-3} />
      <Daisies kind={day} />
      <div className="cafe-shade" />
      {stroked && <Hearts />}
      <Touch box={[1126, 366, 166, 80]} label="Vuốt mèo" onClick={() => setStroked(true)} />
      {children}
    </div>
  );
}
