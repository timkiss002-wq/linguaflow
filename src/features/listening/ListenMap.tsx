import type { ReactNode } from 'react';
import { LETTERS, type MapId } from '@/lib/listening';
import { cn } from '@/lib/utils';

const INK = '#2b3350';
const Label = ({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="18" fontWeight="700" fill={INK} stroke="#fff" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round">
    {children}
  </text>
);
const Tree = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g>
    <rect x={x - r / 7} y={y + r * 0.5} width={r / 3.5} height={r * 0.8} fill="#8a5a3b" />
    <circle cx={x} cy={y} r={r} fill="#5f9d6b" />
  </g>
);

/** The field of the film festival, seen from above, the entrance at the bottom. */
const Field = () => (
  <>
    <rect width="640" height="420" fill="#dcebc8" />
    <rect x="8" y="8" width="624" height="404" rx="14" fill="none" stroke="#b08d5f" strokeWidth="5" strokeDasharray="16 7" />
    <path d="M320 412 V112 M24 236 H612" stroke="#f3e4c4" strokeWidth="24" strokeLinecap="round" />
    <rect x="234" y="30" width="172" height="62" rx="5" fill={INK} />
    <rect x="243" y="38" width="154" height="46" fill="#fff" />
    <text x="320" y="67" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK}>
      Main screen
    </text>
    <path d="M52 112 L104 80 L156 112 V168 H52 Z" fill="#c0694f" />
    <path d="M44 114 L104 76 L164 114" stroke="#8a4b38" strokeWidth="7" fill="none" strokeLinejoin="round" />
    <rect x="90" y="132" width="28" height="36" fill="#8a4b38" />
    <Label x={104} y={190}>
      Barn
    </Label>
    <Tree x={500} y={122} r={38} />
    <Label x={500} y={74}>
      Oak tree
    </Label>
    <ellipse cx="122" cy="330" rx="60" ry="37" fill="#8cc4de" stroke="#6ba7c4" strokeWidth="3" />
    <Label x={122} y={335}>
      Pond
    </Label>
    {[430, 478, 526].map((x, i) => (
      <g key={x}>
        <rect x={x} y="304" width="38" height="28" fill="#fff7ea" stroke="#b08d5f" strokeWidth="2" />
        <path d={`M${x - 3} 304 L${x + 4} 288 H${x + 34} L${x + 41} 304 Z`} fill={['#e8736a', '#f2b838', '#5aa88f'][i]} />
      </g>
    ))}
    <Label x={497} y={356}>
      Food stalls
    </Label>
    <rect x="296" y="396" width="7" height="20" fill={INK} />
    <rect x="337" y="396" width="7" height="20" fill={INK} />
    <Label x={320} y={392}>
      Entrance
    </Label>
  </>
);

/** Fenna Island, north at the top. */
const Island = () => (
  <>
    <rect width="640" height="420" fill="#bfe0ee" />
    <path d="M60 246 Q44 176 116 128 Q150 60 250 50 Q360 20 452 50 Q560 44 606 118 Q640 190 588 250 Q572 330 474 362 Q392 398 316 378 Q196 402 132 340 Q70 320 60 246 Z" fill="#f3e4c4" />
    <path d="M74 246 Q60 184 126 138 Q160 72 252 62 Q360 34 448 62 Q548 58 592 124 Q622 188 574 242 Q558 318 468 348 Q390 382 318 364 Q202 386 142 330 Q86 310 74 246 Z" fill="#cfe3b4" />
    <path d="M196 180 Q186 214 196 246 T182 368" stroke="#8cc4de" strokeWidth="9" fill="none" strokeLinecap="round" />
    <path d="M322 366 V236 Q250 236 196 246 T84 250 M322 236 Q436 214 548 126" stroke="#fff" strokeWidth="13" fill="none" strokeLinecap="round" />
    <path d="M316 222 Q276 170 222 140 Q290 90 392 66" stroke="#b08d5f" strokeWidth="3.5" fill="none" strokeDasharray="4 8" strokeLinecap="round" />
    {[[160, 112], [190, 96], [226, 90], [262, 104], [158, 148], [180, 172], [250, 168], [270, 138]].map(([x, y]) => (
      <Tree key={`${x}${y}`} x={x!} y={y!} r={15} />
    ))}
    <Label x={118} y={92}>
      Wood
    </Label>
    <path d="M184 234 h25 M184 258 h25" stroke="#8a5a3b" strokeWidth="5" strokeLinecap="round" />
    <Label x={206} y={228} anchor="start">
      Bridge
    </Label>
    <ellipse cx="462" cy="276" rx="56" ry="31" fill="#8cc4de" stroke="#6ba7c4" strokeWidth="3" />
    <Label x={462} y={281}>
      Lake
    </Label>
    <path d="M298 228 V206 L322 190 L346 206 V228 Z" fill="#c0694f" />
    <rect x="315" y="212" width="14" height="16" fill="#fff7ea" />
    <Label x={334} y={262} anchor="start">
      Old school
    </Label>
    <path d="M552 122 L557 84 H571 L576 122 Z" fill="#fff" stroke="#e8736a" strokeWidth="3" />
    <rect x="556" y="73" width="16" height="11" fill="#f2b838" />
    <Label x={545} y={100} anchor="end">
      Lighthouse
    </Label>
    <path d="M362 46 l9 13 9 -13 9 13 9 -13 9 13 9 -13" stroke="#8a7a66" strokeWidth="4" fill="none" strokeLinejoin="round" />
    <Label x={426} y={40} anchor="start">
      Cliffs
    </Label>
    <Label x={8} y={206} anchor="start">
      West beach
    </Label>
    <path d="M306 384 h32 l-6 13 h-20 Z M322 384 v-20 l13 14 h-13" fill="#4f79c4" />
    <Label x={322} y={414}>
      Harbour
    </Label>
    <g transform="translate(40 44)">
      <path d="M0 -26 L9 4 L0 -3 L-9 4 Z" fill={INK} />
      <text y="22" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>
        N
      </text>
    </g>
  </>
);

/** Where each letter stands, in the units of the drawings above; the letters go from the top left to the bottom right. */
const SPOTS: Record<MapId, [number, number][]> = {
  field: [[192, 140], [440, 60], [500, 182], [598, 236], [32, 330], [232, 326], [600, 318], [240, 384], [400, 384]],
  island: [[218, 134], [306, 66], [606, 186], [146, 214], [140, 288], [288, 282], [446, 224], [462, 334], [378, 362]],
};
const MAPS: Record<MapId, { draw: () => ReactNode; name: string }> = { field: { draw: Field, name: 'Sơ đồ bãi chiếu phim' }, island: { draw: Island, name: 'Bản đồ hòn đảo' } };

/** A plan with lettered places; a click on a letter answers. `wrong` and `right` colour the letters already judged. */
export function ListenMap({ id, wrong = '', right = '', used = '', onPick }: { id: MapId; wrong?: string; right?: string; used?: string; onPick?: (letter: string) => void }) {
  const { draw: Draw, name } = MAPS[id];
  return (
    <div className="relative overflow-hidden rounded-xl border">
      <svg viewBox="0 0 640 420" className="block w-full" role="img" aria-label={name}>
        <Draw />
      </svg>
      {SPOTS[id].map(([x, y], i) => {
        const letter = LETTERS[i]!;
        const isWrong = wrong.includes(letter);
        const isRight = right.includes(letter);
        return (
          <button
            key={letter}
            type="button"
            aria-label={`Chữ ${letter} trên bản đồ`}
            disabled={!onPick || isWrong || used.includes(letter)}
            onClick={() => onPick?.(letter)}
            style={{ left: `${x / 6.4}%`, top: `${y / 4.2}%` }}
            className={cn(
              'absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-foreground bg-card text-sm font-bold shadow-soft sm:size-8',
              onPick && !isWrong && !used.includes(letter) && 'hover:bg-primary hover:text-primary-foreground',
              used.includes(letter) && !isRight && 'border-muted-foreground/50 text-muted-foreground',
              isWrong && 'border-destructive text-destructive line-through',
              isRight && 'border-success bg-success text-white',
            )}
          >
            {letter}
          </button>
        );
      })}
    </div>
  );
}
