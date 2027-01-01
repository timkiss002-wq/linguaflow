import type { ReactNode } from 'react';
import type { PlaceId } from '@/lib/grammar-ways';
import { cn } from '@/lib/utils';
import type { Speaker } from './useConversation';

const INK = '#2b2f4a';

export interface Look {
  skin: string;
  hair: string;
  top: string;
  style: 'long' | 'bun' | 'short' | 'wavy' | 'cap';
  beard?: boolean;
  glasses?: boolean;
}
export const LOOKS: Record<string, Look> = {
  Linh: { skin: '#f3c9a5', hair: '#3a2a2a', top: '#e8736a', style: 'long' },
  Mai: { skin: '#f0c19a', hair: '#2b2230', top: '#5aa88f', style: 'bun', glasses: true },
  Nam: { skin: '#e8b48c', hair: '#26232b', top: '#4f79c4', style: 'short' },
  teacher: { skin: '#f2c8a2', hair: '#33282c', top: '#8d6fb8', style: 'bun' },
  doctor: { skin: '#eebd96', hair: '#3b3a40', top: '#ffffff', style: 'short', glasses: true },
  David: { skin: '#f7d6bf', hair: '#b9773f', top: '#6f8f55', style: 'wavy', beard: true },
};
export const ME: Look = { skin: '#efbf98', hair: '#2f2a35', top: '#f2b838', style: 'cap' };

/** A person from the waist up; (0,0) is the middle of the neck. `dir`: 1 looks right, -1 looks left. */
export function Person({ x, y, dir, look, talking }: { x: number; y: number; dir: 1 | -1; look: Look; talking: boolean }) {
  const { skin, hair, top, style } = look;
  return (
    <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
      <g className={cn(talking && 'motion-safe:animate-[scene-nod_1.1s_ease-in-out_infinite]')}>
        {style === 'long' && <path d="M-42 -62 C-52 -10 -46 34 -34 46 L34 46 C46 30 46 -14 38 -64 Z" fill={hair} />}
        {style === 'bun' && <circle cx="-12" cy="-98" r="18" fill={hair} />}
      </g>
      <path d="M-66 150 C-70 60 -54 28 -16 20 L16 20 C54 28 70 60 66 150 Z" fill={top} />
      <path d="M-16 20 C-10 36 10 36 16 20 L12 -10 L-12 -10 Z" fill={skin} />
      <g className={cn(talking && 'motion-safe:animate-[scene-nod_1.1s_ease-in-out_infinite]')}>
        <ellipse cx="0" cy="-48" rx="35" ry="41" fill={skin} />
        <circle cx="-34" cy="-44" r="7" fill={skin} />
        {look.beard && <path d="M-33 -40 C-30 -2 -14 0 2 0 C20 0 32 -6 34 -40 C24 -26 -14 -24 -33 -40 Z" fill={hair} />}
        {(style === 'long' || style === 'bun') && <path d="M-38 -44 C-46 -100 40 -112 38 -48 C30 -62 18 -72 4 -74 C-10 -70 -30 -66 -38 -44 Z" fill={hair} />}
        {style === 'short' && <path d="M-37 -48 C-42 -98 36 -108 37 -56 C28 -70 6 -74 -14 -70 C-26 -68 -32 -60 -37 -48 Z" fill={hair} />}
        {style === 'wavy' && <path d="M-38 -44 C-52 -70 -36 -98 -16 -94 C-4 -106 20 -102 26 -90 C42 -86 44 -66 36 -54 C26 -72 4 -72 -8 -70 C-24 -72 -32 -60 -38 -44 Z" fill={hair} />}
        {style === 'cap' && (
          <>
            <path d="M-37 -46 C-38 -62 -34 -70 -28 -74 L30 -74 C35 -66 36 -60 35 -54 L28 -64 L-26 -62 Z" fill={hair} />
            <path d="M-37 -66 C-36 -102 34 -104 37 -68 L56 -62 C58 -58 54 -56 48 -57 L-37 -62 Z" fill="#3f5fb0" />
          </>
        )}
        <g fill={INK} className="motion-safe:animate-[scene-blink_4.5s_infinite]" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          <circle cx="-3" cy="-48" r="3.6" />
          <circle cx="21" cy="-48" r="3.6" />
        </g>
        {look.glasses && (
          <g fill="none" stroke={INK} strokeWidth="2.4">
            <circle cx="-4" cy="-48" r="10" />
            <circle cx="21" cy="-48" r="10" />
            <path d="M6 -49 h5 M-14 -50 L-32 -52" />
          </g>
        )}
        <path d="M-9 -59 q6 -4 12 -1 M15 -60 q6 -3 11 1" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M12 -42 q5 6 -1 9" stroke="#c98d69" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <circle cx="-12" cy="-32" r="6" fill="#ee9a83" opacity=".45" />
        <circle cx="28" cy="-32" r="5" fill="#ee9a83" opacity=".45" />
        {talking ? (
          <ellipse cx="9" cy="-24" rx="8" ry="6" fill="#8c3140" className="motion-safe:animate-[scene-talk_.32s_ease-in-out_infinite_alternate]" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        ) : (
          <path d="M0 -26 q9 9 18 0" stroke={look.beard ? '#fff' : '#8c3140'} strokeWidth="3" fill="none" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
}

function Cafe({ people }: { people: ReactNode }) {
  return (
    <>
      <rect width="640" height="420" fill="#f6e3c8" />
      <rect y="250" width="640" height="170" fill="#c98f5f" />
      <rect x="36" y="34" width="190" height="150" rx="10" fill="#bfe0ee" stroke="#8a5a3b" strokeWidth="9" />
      <circle cx="176" cy="74" r="17" fill="#ffe08a" />
      <path d="M41 150 q34 -44 70 -12 q32 -36 110 8 V179 H41 Z" fill="#8cc09a" />
      <path d="M131 34 V184 M36 108 H226" stroke="#8a5a3b" strokeWidth="6" />
      <rect x="430" y="96" width="180" height="9" rx="3" fill="#8a5a3b" />
      <rect x="430" y="166" width="180" height="9" rx="3" fill="#8a5a3b" />
      {[444, 474, 504].map((x, i) => (
        <rect key={x} x={x} y="68" width="21" height="28" rx="4" fill={['#e8736a', '#fff7ea', '#5aa88f'][i]} />
      ))}
      <path d="M552 96 v-14 q-20 -4 -20 -24 q20 0 20 18 q2 -26 24 -26 q0 24 -20 32 v14 Z" fill="#5f9d6b" />
      <rect x="538" y="82" width="32" height="14" rx="3" fill="#d9774f" />
      {[448, 484, 520, 556].map((x) => (
        <path key={x} d={`M${x} 144 h24 v14 q0 8 -8 8 h-8 q-8 0 -8 -8 Z`} fill="#fff7ea" />
      ))}
      <rect x="272" y="44" width="118" height="84" rx="6" fill="#37405e" stroke="#8a5a3b" strokeWidth="6" />
      <path d="M290 66 h50 M290 84 h72 M290 102 h42" stroke="#f6e3c8" strokeWidth="5" strokeLinecap="round" />
      <path d="M320 0 V18" stroke={INK} strokeWidth="3" />
      <path d="M296 32 q24 -30 48 0 Z" fill="#e8a33a" />
      {people}
      <ellipse cx="320" cy="356" rx="236" ry="34" fill="#7d4c30" />
      <ellipse cx="320" cy="348" rx="236" ry="32" fill="#a5683f" />
      {[226, 404].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy="350" rx="33" ry="8" fill="#fff" />
          <path d={`M${x - 19} 318 h38 v16 q0 13 -13 13 h-12 q-13 0 -13 -13 Z`} fill={i ? '#f7f1e6' : '#e8736a'} />
          <path d={`M${x + 19} 322 q14 2 1 16`} stroke={i ? '#f7f1e6' : '#e8736a'} strokeWidth="5" fill="none" />
          <ellipse cx={x} cy="318" rx="19" ry="5" fill="#6d4028" />
          <path d={`M${x - 6} 308 q-7 -9 0 -17 M${x + 7} 308 q-7 -9 0 -17`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" className="motion-safe:animate-pulse" />
        </g>
      ))}
    </>
  );
}

function Market({ people }: { people: ReactNode }) {
  const colors = ['#e8736a', '#f2b838', '#5aa88f', '#4f79c4', '#e59bb4', '#8d6fb8'];
  return (
    <>
      <rect width="640" height="420" fill="#e9f1f3" />
      <rect y="292" width="640" height="128" fill="#cfdadd" />
      <path d="M0 330 H640 M0 380 H640 M120 292 L60 420 M320 292 V420 M520 292 L580 420" stroke="#bccacd" strokeWidth="2" />
      <rect x="24" y="0" width="592" height="36" fill="#3f8f6c" />
      <text x="320" y="25" textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff" letterSpacing="4">
        FRESH &amp; LOCAL
      </text>
      <rect x="24" y="36" width="592" height="258" fill="#fbfdfd" />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          {Array.from({ length: 17 }, (_, i) => {
            const c = colors[(i * 5 + row * 2) % colors.length]!;
            const x = 38 + i * 33.6;
            const y = 114 + row * 76;
            return row === 1 && i % 3 === 0 ? (
              <g key={i} fill={c}>
                <circle cx={x + 7} cy={y - 9} r="9" />
                <circle cx={x + 20} cy={y - 9} r="9" />
                <circle cx={x + 13} cy={y - 24} r="9" />
              </g>
            ) : i % 2 ? (
              <g key={i}>
                <rect x={x} y={y - 42} width="25" height="42" rx="4" fill={c} />
                <rect x={x} y={y - 29} width="25" height="13" fill="#fff" opacity=".75" />
              </g>
            ) : (
              <path key={i} d={`M${x + 8} ${y - 48} h9 v11 q8 4 8 13 v24 h-25 v-24 q0 -9 8 -13 Z`} fill={c} />
            );
          })}
          <rect x="24" y={114 + row * 76} width="592" height="9" fill="#9fb3b8" />
          {[70, 190, 310, 430, 550].map((x) => (
            <rect key={x} x={x} y={112 + row * 76} width="32" height="13" rx="2" fill="#ffe08a" />
          ))}
        </g>
      ))}
      {people}
      <g>
        <path d="M232 330 H410 L392 400 H252 Z" fill="#dfe7ea" stroke="#7d9096" strokeWidth="5" />
        <path d="M262 330 l8 70 M296 330 l3 70 M330 330 v70 M364 330 l-6 70 M238 354 H404 M246 378 H398" stroke="#7d9096" strokeWidth="2.6" />
        <path d="M410 330 L436 306 H458" stroke="#7d9096" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M258 330 q-4 -30 16 -36 q22 2 18 36 Z" fill="#5f9d6b" />
        <rect x="300" y="290" width="26" height="40" rx="4" fill="#f2b838" />
        <circle cx="348" cy="317" r="14" fill="#e8736a" />
        <circle cx="374" cy="318" r="13" fill="#e8736a" />
      </g>
    </>
  );
}

function Park({ people }: { people: ReactNode }) {
  return (
    <>
      <rect width="640" height="420" fill="#cfe9f4" />
      <circle cx="548" cy="66" r="32" fill="#ffd979" />
      <g fill="#fff" className="motion-safe:animate-[scene-drift_16s_ease-in-out_infinite_alternate]">
        <path d="M70 84 q4 -26 30 -22 q14 -24 38 -8 q28 -4 28 22 q0 10 -12 10 H80 q-10 0 -10 -2 Z" />
        <path d="M352 58 q4 -18 22 -16 q12 -18 30 -4 q20 0 20 18 q0 6 -8 6 H360 q-8 0 -8 -4 Z" />
      </g>
      <path d="M0 224 q90 -56 190 -20 q110 -60 220 -6 q110 -46 230 16 V300 H0 Z" fill="#9fd0a0" />
      <path d="M0 262 H640 V300 H0 Z" fill="#8cc4de" />
      <path d="M60 276 h60 M220 284 h80 M420 274 h70 M540 286 h50" stroke="#fff" strokeWidth="3" opacity=".7" strokeLinecap="round" />
      <path d="M0 292 q160 -14 320 0 t320 0 V420 H0 Z" fill="#79b77a" />
      {[[44, 1], [600, 0.86]].map(([x, k]) => (
        <g key={x} transform={`translate(${x} 306) scale(${k})`}>
          <path d="M-9 0 L-6 -104 H8 L12 0 Z" fill="#8a5a3b" />
          <circle cx="0" cy="-146" r="52" fill="#4f9560" />
          <circle cx="-36" cy="-116" r="34" fill="#5fa870" />
          <circle cx="36" cy="-118" r="36" fill="#5fa870" />
        </g>
      ))}
      <rect x="112" y="258" width="416" height="17" rx="5" fill="#b57947" />
      <rect x="112" y="286" width="416" height="17" rx="5" fill="#a56a3c" />
      {people}
      <rect x="96" y="350" width="448" height="19" rx="6" fill="#c08450" />
      <path d="M132 369 v44 M508 369 v44" stroke="#5b6473" strokeWidth="11" strokeLinecap="round" />
      {[[30, 392], [76, 408], [566, 398], [612, 384], [300, 404]].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0 v12" stroke="#4f9560" strokeWidth="3" />
          <circle r="6" fill={i % 2 ? '#fff' : '#f7a6b4'} />
          <circle r="2.4" fill="#f2b838" />
        </g>
      ))}
    </>
  );
}

const PLACE = { cafe: Cafe, supermarket: Market, park: Park };
const NAME: Record<PlaceId, string> = { cafe: 'quán cafe', supermarket: 'siêu thị', park: 'công viên' };

/** The place with the two people in it; whoever speaks moves. The other person sits on the left, the learner on the right. */
export function ScenePicture({ place, who, look = who, speaker, className }: { place: PlaceId; who: string; /** whose looks the other person has */ look?: string; speaker: Speaker; className?: string }) {
  const Place = PLACE[place];
  const y = place === 'supermarket' ? 226 : 222;
  return (
    <svg viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" className={cn('block w-full', className)} role="img" aria-label={`Bạn và ${who} ở ${NAME[place]}`}>
      <Place
        people={
          <>
            <Person x={200} y={y} dir={1} look={LOOKS[look] ?? LOOKS.Linh!} talking={speaker === 'them'} />
            <Person x={440} y={y} dir={-1} look={ME} talking={speaker === 'me'} />
          </>
        }
      />
    </svg>
  );
}
