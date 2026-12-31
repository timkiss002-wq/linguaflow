import type { ReactNode } from 'react';
import { Person, type Look } from '@/features/scenes/ScenePicture';
import type { Lesson } from '@/lib/listening';
import { cn } from '@/lib/utils';

const LOOKS: Record<string, Look> = {
  Tessa: { skin: '#f3c9a5', hair: '#8a4b2d', top: '#5aa88f', style: 'long' },
  Owen: { skin: '#f7d6bf', hair: '#5b3a29', top: '#4f79c4', style: 'short', glasses: true },
  Clerk: { skin: '#e8b48c', hair: '#2b2230', top: '#3f8f6c', style: 'bun' },
  Marco: { skin: '#efbf98', hair: '#2f2a35', top: '#e8736a', style: 'wavy', beard: true },
  Ruth: { skin: '#f7d6bf', hair: '#9a9aa8', top: '#37518f', style: 'bun', glasses: true },
  Hana: { skin: '#f0c19a', hair: '#26232b', top: '#e8736a', style: 'long' },
  Leo: { skin: '#c98d69', hair: '#26232b', top: '#f2b838', style: 'wavy' },
  Landlady: { skin: '#f7d6bf', hair: '#b9773f', top: '#8d6fb8', style: 'bun' },
  Daniel: { skin: '#c98d69', hair: '#26232b', top: '#4f79c4', style: 'short' },
  Guide: { skin: '#efbf98', hair: '#6b4a2f', top: '#5f7f4a', style: 'cap' },
  Grace: { skin: '#f7d6bf', hair: '#d3a24a', top: '#37518f', style: 'long' },
  Nick: { skin: '#efbf98', hair: '#6b4a2f', top: '#37518f', style: 'cap', beard: true },
  Steve: { skin: '#f7d6bf', hair: '#9a9aa8', top: '#4f79c4', style: 'short', beard: true },
  Paula: { skin: '#f3c9a5', hair: '#8a4b2d', top: '#e59bb4', style: 'long' },
  Priya: { skin: '#c98d69', hair: '#26232b', top: '#f2b838', style: 'long' },
  Jack: { skin: '#f7d6bf', hair: '#b9773f', top: '#5aa88f', style: 'wavy' },
  Ella: { skin: '#f3c9a5', hair: '#5b3a29', top: '#8d6fb8', style: 'bun', glasses: true },
  Ben: { skin: '#e8b48c', hair: '#2f2a35', top: '#e8736a', style: 'short' },
  Helen: { skin: '#f7d6bf', hair: '#9a9aa8', top: '#5aa88f', style: 'long', glasses: true },
  Ravi: { skin: '#c98d69', hair: '#26232b', top: '#37405e', style: 'short', beard: true },
  'p4-banana': { skin: '#efbf98', hair: '#5b3a29', top: '#3f8f6c', style: 'short', glasses: true },
  'p4-fog': { skin: '#f0c19a', hair: '#26232b', top: '#4f79c4', style: 'bun' },
  'p4-sleep': { skin: '#f3c9a5', hair: '#6e6a75', top: '#37405e', style: 'short', glasses: true },
  'p4-boxes': { skin: '#c98d69', hair: '#2b2230', top: '#e8736a', style: 'long' },
};

/** Two rooms and a telephone line between them. */
const Call = () => (
  <>
    <rect width="320" height="420" fill="#f6e3c8" />
    <rect x="320" width="320" height="420" fill="#d5e6ee" />
    <rect x="40" y="40" width="96" height="70" rx="8" fill="#bfe0ee" stroke="#8a5a3b" strokeWidth="7" />
    <path d="M88 40 V110" stroke="#8a5a3b" strokeWidth="5" />
    <rect x="500" y="118" width="110" height="8" rx="3" fill="#7d9096" />
    {[506, 526, 546, 572].map((x, i) => (
      <rect key={x} x={x} y={i % 2 ? 76 : 70} width="16" height={i % 2 ? 42 : 48} rx="2" fill={['#e8736a', '#5aa88f', '#f2b838', '#8d6fb8'][i]} />
    ))}
    <rect x="316" width="8" height="420" fill="#fff" />
  </>
);
const Library = () => (
  <>
    <rect width="640" height="420" fill="#f1e6d6" />
    {[0, 1].map((r) => (
      <g key={r}>
        {Array.from({ length: 26 }, (_, i) => (
          <rect key={i} x={30 + i * 22.6} y={36 + r * 92 + ((i * 7) % 3) * 6} width="17" height={64 - ((i * 7) % 3) * 6} rx="2" fill={['#e8736a', '#f2b838', '#5aa88f', '#4f79c4', '#e59bb4', '#8d6fb8'][(i * 5 + r) % 6]} />
        ))}
        <rect x="20" y={100 + r * 92} width="600" height="10" rx="3" fill="#a5683f" />
      </g>
    ))}
  </>
);
const Hall = () => (
  <>
    <rect width="640" height="420" fill="#e6ecf5" />
    <rect y="300" width="640" height="120" fill="#c9b08f" />
    {[70, 500].map((x) => (
      <g key={x}>
        <rect x={x - 6} y="40" width="82" height="16" fill="#fff" />
        <rect x={x} y="56" width="70" height="230" fill="#f7f8fb" />
        <path d={`M${x + 18} 62 V280 M${x + 35} 62 V280 M${x + 52} 62 V280`} stroke="#d5dbe8" strokeWidth="5" />
        <rect x={x - 6} y="286" width="82" height="16" fill="#fff" />
      </g>
    ))}
    <rect x="170" y="48" width="104" height="80" fill="#bfe0ee" stroke="#d3a24a" strokeWidth="9" />
    <path d="M184 112 h76 l-14 12 h-48 Z M222 108 V68 l26 34 Z" fill="#37405e" />
    <rect x="372" y="48" width="98" height="80" fill="#f6e3c8" stroke="#d3a24a" strokeWidth="9" />
    <path d="M390 104 q14 -40 30 -14 t34 -18" stroke="#a5683f" strokeWidth="4" fill="none" strokeDasharray="7 6" />
  </>
);
const Night = () => (
  <>
    <rect width="640" height="420" fill="#1d2a4a" />
    <circle cx="520" cy="80" r="34" fill="#fdf0c4" />
    {[60, 150, 240, 400, 600, 330].map((x, i) => (
      <circle key={x} cx={x} cy={40 + ((i * 47) % 90)} r="2.5" fill="#fff" />
    ))}
    {[40, 130, 470, 580].map((x, i) => (
      <g key={x}>
        <rect x={x - 9} y="180" width="18" height="160" fill="#2f2436" />
        <path d={`M${x} ${50 + i * 12} L${x + 62} 230 H${x - 62} Z`} fill={i % 2 ? '#24503f' : '#1d4536'} />
      </g>
    ))}
    <rect y="320" width="640" height="100" fill="#17352b" />
    <path d="M206 96 q12 -14 24 0 q12 -14 24 0 q-12 -4 -24 10 q-12 -14 -24 -10 Z" fill="#0e1730" />
  </>
);
/** The festival field at dusk, the big screen behind. */
const Cinema = () => (
  <>
    <rect width="640" height="420" fill="#f3b48b" />
    <rect width="640" height="150" fill="#8d7fb5" />
    <circle cx="96" cy="196" r="30" fill="#ffe08a" />
    <path d="M0 236 q160 -40 320 -8 t320 -10 V420 H0 Z" fill="#6f9a6b" />
    <rect x="404" y="64" width="190" height="112" rx="5" fill="#2b3350" />
    <rect x="413" y="73" width="172" height="94" fill="#fdf6e6" />
    <path d="M482 98 l38 22 -38 22 Z" fill="#e8736a" />
    <path d="M428 176 V262 M570 176 V262" stroke="#2b3350" strokeWidth="8" />
    <path d="M20 40 Q170 100 330 36" stroke="#2b3350" strokeWidth="3" fill="none" />
    {[60, 112, 166, 220, 274].map((x, i) => (
      <circle key={x} cx={x} cy={[58, 72, 76, 70, 56][i]} r="7" fill="#ffe08a" />
    ))}
    <path d="M60 330 l54 -74 54 74 Z" fill="#fff7ea" />
    <path d="M114 256 l-14 74 h28 Z" fill="#e8736a" />
  </>
);
/** On the boat, the island ahead. */
const Boat = () => (
  <>
    <rect width="640" height="420" fill="#cfe9f4" />
    <circle cx="86" cy="70" r="30" fill="#ffd979" />
    <path d="M370 214 q36 -70 92 -58 q50 -46 110 2 q34 12 50 56 Z" fill="#79b77a" />
    <path d="M560 160 l5 -44 h14 l5 44 Z" fill="#fff" stroke="#e8736a" strokeWidth="3" />
    <rect x="563" y="104" width="18" height="12" fill="#f2b838" />
    <path d="M0 214 H640 V420 H0 Z" fill="#6fb3d2" />
    <path d="M40 240 h70 M200 254 h90 M420 244 h80 M540 268 h60" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    <path d="M180 78 q12 -12 22 0 q10 -12 22 0" stroke="#2b3350" strokeWidth="4" fill="none" strokeLinecap="round" />
    <rect y="318" width="640" height="102" fill="#f4f1ea" />
    <path d="M0 282 H640" stroke="#fff" strokeWidth="9" />
    {[40, 150, 490, 600].map((x) => (
      <path key={x} d={`M${x} 282 V330`} stroke="#fff" strokeWidth="8" />
    ))}
  </>
);
/** A workroom: a bridge on the board. */
const Workshop = () => (
  <>
    <rect width="640" height="420" fill="#e3ecf0" />
    <rect x="196" y="28" width="248" height="142" rx="6" fill="#fff" stroke="#7d9096" strokeWidth="7" />
    <path d="M214 132 H426 M262 60 V146 M378 60 V146" stroke="#4f79c4" strokeWidth="5" strokeLinecap="round" />
    <path d="M214 118 Q262 66 262 62 Q320 150 378 62 Q378 66 426 118" stroke="#e8736a" strokeWidth="4" fill="none" />
    <path d="M286 98 V132 M304 114 V132 M336 114 V132 M354 98 V132" stroke="#e8736a" strokeWidth="2.5" />
    {[36, 74, 112].map((x, i) => (
      <rect key={x} x={x} y={90 - i * 8} width="28" height={60 + i * 8} rx="3" fill={['#f2b838', '#5aa88f', '#e8736a'][i]} />
    ))}
    <rect x="24" y="150" width="134" height="9" rx="3" fill="#a5683f" />
    <circle cx="548" cy="88" r="34" fill="#fff" stroke="#37405e" strokeWidth="6" />
    <path d="M548 88 V66 M548 88 l15 9" stroke="#37405e" strokeWidth="5" strokeLinecap="round" />
  </>
);
const Lecture = ({ id }: { id: string }) => (
  <>
    <rect width="640" height="420" fill="#eae6f2" />
    <rect x="50" y="30" width="250" height="160" rx="6" fill="#fff" stroke="#37405e" strokeWidth="8" />
    {id === 'p4-banana' ? (
      <>
        <path d="M112 66 q-8 70 64 92 q46 12 70 -12 q-40 0 -72 -24 q-34 -24 -40 -60 Z" fill="#f2b838" stroke="#c98d2b" strokeWidth="4" strokeLinejoin="round" />
        <path d="M112 66 l-2 -12 20 -2 4 10" fill="#8a5a3b" />
      </>
    ) : id === 'p4-fog' ? (
      <>
        <path d="M66 172 L130 116 L176 146 L226 104 L286 172 Z" fill="#a9b7a0" />
        <path d="M112 132 V62 M238 132 V62" stroke="#37405e" strokeWidth="6" strokeLinecap="round" />
        <path d="M112 68 H238 V112 H112 Z M112 83 H238 M112 98 H238 M137 68 V112 M162 68 V112 M188 68 V112 M213 68 V112" stroke="#4f79c4" strokeWidth="2.5" fill="none" />
        <path d="M70 58 q14 -14 30 -2 q14 -12 28 2 M210 46 q14 -14 30 -2 q14 -12 28 2" stroke="#9fb3b8" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : id === 'p4-boxes' ? (
      <>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={98 + (i % 3) * 52} y={78 + Math.floor(i / 3) * 28} width="48" height="24" fill={['#e8736a', '#4f79c4', '#f2b838', '#5aa88f', '#8d6fb8', '#e8736a'][i]} />
        ))}
        <path d="M76 138 H278 L256 166 H98 Z" fill="#37405e" />
      </>
    ) : (
      <>
        <path d="M80 56 V164 H274" stroke="#37405e" strokeWidth="4" fill="none" />
        <path d="M84 62 Q104 142 270 154" stroke="#e8736a" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    )}
    <rect y="330" width="640" height="90" fill="#cbbfa8" />
  </>
);

/** A picture for a listening lesson: who is talking, and where. */
export function ListenPicture({ lesson, speaker, className }: { lesson: Lesson; speaker: string | null; className?: string }) {
  const names = Object.keys(lesson.cast);
  const own: Record<string, ReactNode> = { 'p2-walk': <Night />, 'p2-cinema': <Cinema />, 'p2-island': <Boat />, 'p3-bridges': <Workshop /> };
  const back: ReactNode = own[lesson.id] ?? { 1: <Call />, 2: <Hall />, 3: <Library />, 4: <Lecture id={lesson.id} /> }[lesson.part];
  const alone = names.length === 1;
  // the speaker stands beside what is to be seen, not in front of it
  const spot = lesson.part === 4 ? 460 : lesson.id === 'p2-cinema' ? 250 : lesson.id === 'p2-island' ? 230 : 320;
  return (
    <svg viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" className={cn('block w-full', className)} role="img" aria-label={`Tranh bài nghe ${lesson.title}`}>
      {back}
      {names.map((n, i) => {
        const x = alone ? spot : i ? 460 : 180;
        const dir = lesson.part === 4 ? -1 : i ? -1 : 1;
        return (
          <g key={n}>
            <Person x={x} y={232} dir={dir} look={LOOKS[n] ?? LOOKS[lesson.id] ?? LOOKS.Tessa!} talking={speaker === n} />
            {lesson.part === 1 && <rect x={x - dir * 38 - 8} y="164" width="16" height="44" rx="5" fill="#2b2f4a" />}
          </g>
        );
      })}
      {lesson.part === 3 && (
        <>
          <rect y="352" width="640" height="68" fill="#a5683f" />
          <path d="M268 352 l10 -58 h84 l10 58 Z" fill="#c9d2dc" />
          <rect x="256" y="350" width="128" height="8" rx="3" fill="#8f9bab" />
        </>
      )}
      {lesson.part === 4 && <path d="M392 330 H528 L514 420 H406 Z" fill="#8a5a3b" />}
    </svg>
  );
}
