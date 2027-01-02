import type { CSSProperties, ReactNode } from 'react';
import { Layer } from './stage';

/** The same "random" number for the same n, so the tiles do not change between two drawings. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const LEAF = 'M0 0C-24 -18 -24 -60 0 -88C24 -60 24 -18 0 0Z';
/** A branch of the coffee plant painted on the wall, tone on tone. */
function Branch({ stem, leaves, berries }: { stem: string; leaves: [x: number, y: number, turn: number, size: number][]; berries: [number, number][] }) {
  return (
    <g>
      <path d={stem} stroke="var(--mural)" strokeWidth="7" fill="none" strokeLinecap="round" />
      {leaves.map(([x, y, turn, size]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
          <path d={LEAF} fill="var(--mural)" />
          <path d="M0 -4V-76M0 -22L-11 -34M0 -22L11 -34M0 -42L-12 -55M0 -42L12 -55" stroke="var(--wall-1)" strokeWidth="2.600" strokeLinecap="round" />
        </g>
      ))}
      {berries.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="10" fill="var(--berry)" />
      ))}
    </g>
  );
}

/** Wall, painting and tiles: everything that never moves. */
export function Room() {
  const tiles: ReactNode[] = [];
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 41; col++) {
      const n = noise(row * 97 + col * 13);
      tiles.push(<rect key={`${row}:${col}`} x={col * 40 - (row % 2 ? 20 : 0) + 1.5} y={384 + row * 34 + 1.5} width="37" height="31" rx="2.500" fill={`var(--tile-${1 + Math.floor(n * 4)})`} />);
    }
  const shine = Array.from({ length: 34 }, (_, i) => {
    const col = Math.floor(noise(i + 3) * 40);
    const row = Math.floor(noise(i + 41) * 4);
    return `M${col * 40 - (row % 2 ? 20 : 0) + 8} ${384 + row * 34 + 9}h${10 + Math.floor(noise(i) * 12)}`;
  }).join('');
  return (
    <Layer box={[0, -140, 1600, 700]}>
      <defs>
        <linearGradient id="cafe-wall" x2="0" y2="1">
          <stop offset=".2" stopColor="var(--wall-1)" />
          <stop offset="1" stopColor="var(--wall-2)" />
        </linearGradient>
        <radialGradient id="cafe-glow">
          <stop offset="0" stopColor="#ffe2a0" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ffd07a" stopOpacity=".42" />
          <stop offset="1" stopColor="#ffb64f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="-140" width="1600" height="560" fill="url(#cafe-wall)" />
      <Branch
        stem="M700 392C716 300 752 214 820 150C842 130 860 112 872 78"
        leaves={[
          [708, 344, -52, 0.9],
          [724, 296, 56, 0.95],
          [742, 258, -46, 1],
          [772, 206, 64, 0.9],
          [792, 180, -34, 0.95],
          [834, 138, 70, 0.8],
          [846, 126, -24, 0.9],
          [872, 80, 18, 0.9],
        ]}
        berries={[
          [736, 278],
          [752, 268],
          [806, 166],
          [822, 160],
        ]}
      />
      <Branch
        stem="M-10 360C20 280 24 180 84 96C110 60 150 30 210 14"
        leaves={[
          [8, 306, 50, 0.95],
          [20, 250, -40, 1],
          [34, 200, 58, 1],
          [60, 138, -30, 1],
          [86, 98, 74, 0.95],
          [128, 50, -14, 0.95],
          [158, 34, 96, 0.9],
          [212, 14, 62, 0.95],
        ]}
        berries={[
          [26, 226],
          [42, 232],
          [110, 72],
          [102, 88],
        ]}
      />
      {/* sunlight from the street door, on the wall */}
      <path d="M250 40H390L330 196H190ZM404 40H544L484 196H344ZM184 212H324L270 352H130ZM338 212H478L424 352H284Z" fill="var(--sun)" opacity="var(--beam)" />

      {/* glazed tiles below the rail */}
      <rect x="0" y="378" width="1600" height="150" fill="var(--grout)" />
      {tiles}
      <path d={shine} stroke="#fff" strokeOpacity=".22" strokeWidth="3.400" strokeLinecap="round" />
      <rect x="0" y="366" width="1600" height="15" fill="var(--wood-1)" />
      <rect x="0" y="366" width="1600" height="5" fill="var(--wood-3)" />
      <rect x="0" y="381" width="1600" height="7" fill="#000" opacity=".16" />

      {/* the frame casts a shadow to the left */}
      <path d="M1100 446V200A245 184 0 0 1 1345 16L1345 40L1136 440Z" fill="#000" opacity=".1" />

    </Layer>
  );
}

export function Clock({ hour, minute }: { hour: number; minute: number }) {
  return (
    <Layer box={[1000, 146, 100, 104]}>
      <g transform="translate(1052 196)">
        <circle cx="-4" cy="5" r="42" fill="#000" opacity=".14" />
        <circle r="41" fill="var(--wood-1)" />
        <circle r="33" fill="#fffaf0" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={i % 3 ? 'M0 -29V-26' : 'M0 -29V-22'} stroke="#1f2c63" strokeWidth={i % 3 ? 2 : 3.600} strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
        <path d="M0 4V-15" stroke="#1f2c63" strokeWidth="5" strokeLinecap="round" transform={`rotate(${(hour % 12) * 30 + minute / 2})`} />
        <path d="M0 5V-22" stroke="#1f2c63" strokeWidth="3.200" strokeLinecap="round" transform={`rotate(${minute * 6})`} />
        <circle r="3.600" fill="#d8402c" />
      </g>
    </Layer>
  );
}

/** The frame in front of the glass, with its sill. */
export function Frame() {
  return (
    <Layer box={[1096, 16, 500, 470]}>
      <path fillRule="evenodd" d="M1118 448V200A227 168 0 0 1 1572 200V448ZM1136 440H1554V200A209 150 0 0 0 1136 200Z" fill="var(--frame)" />
      <path d="M1136 200A209 150 0 0 1 1554 200V212A209 150 0 0 0 1136 212Z" fill="#000" opacity=".16" />
      <path d="M1340 50h10V440h-10ZM1136 196h418v9H1136ZM1136 318h418v8H1136Z" fill="var(--frame)" />
      <path d="M1350 60V440M1136 205H1554M1136 326H1554" stroke="#000" strokeOpacity=".14" strokeWidth="4" />
      <path d="M1118 448V200A227 168 0 0 1 1345 32" stroke="#fff" strokeOpacity=".35" strokeWidth="4" fill="none" />
      {/* the sill */}
      <rect x="1100" y="440" width="490" height="20" rx="3" fill="var(--wood-2)" />
      <rect x="1100" y="440" width="490" height="6" rx="3" fill="var(--wood-3)" />
      <rect x="1108" y="460" width="474" height="9" fill="#000" opacity=".2" />
    </Layer>
  );
}

/** Small plants on the sill, at the far end. */
export function SillPlants() {
  return (
    <Layer box={[1420, 340, 170, 110]}>
      <path d="M1470 404C1452 392 1446 372 1452 352C1466 360 1474 372 1476 388C1476 368 1484 352 1498 344C1504 362 1498 384 1486 402Z" fill="var(--leaf)" />
      <path d="M1476 404C1478 384 1492 370 1512 368C1512 386 1500 400 1486 406ZM1470 406C1462 392 1448 384 1432 386C1438 400 1452 408 1466 408Z" fill="var(--leaf-2)" />
      <path d="M1450 404H1506L1500 440H1456Z" fill="#f3f0ea" />
      <path d="M1450 404H1466L1468 440H1456Z" fill="#cfd6e2" />
      <path d="M1453 418H1503" stroke="#d8402c" strokeWidth="5" />
      <path d="M1524 412C1520 398 1526 388 1532 380C1538 388 1540 400 1538 412ZM1538 412C1540 398 1550 390 1560 388C1560 402 1552 412 1544 414ZM1526 412C1520 402 1512 398 1506 398C1510 408 1518 414 1526 414Z" fill="var(--leaf-3)" />
      <path d="M1514 412H1556L1550 440H1520Z" fill="#d9774f" />
      <path d="M1514 412H1526L1528 440H1520Z" fill="#b25a38" />
    </Layer>
  );
}

/** The ginger cat of the house. It sleeps on the sill, opens its eyes when something good happens, and can be stroked. */
export function Cat({ awake }: { awake: boolean }) {
  return (
    <>
      <Layer box={[1100, 410, 70, 120]} className="cafe-tail">
        <path d="M1150 428C1126 428 1116 448 1122 470C1126 486 1122 498 1108 500" stroke="#e08a35" strokeWidth="15" fill="none" strokeLinecap="round" />
        <path d="M1117 458l14 -4M1118 474l14 0M1120 488l10 6" stroke="#b9651f" strokeWidth="5" strokeLinecap="round" />
        <path d="M1113 499.500L1108 500" stroke="#fff6e6" strokeWidth="15" strokeLinecap="round" />
      </Layer>
      <Layer box={[1126, 360, 170, 86]}>
        <g className="cafe-purr">
          <path d="M1134 440C1126 402 1158 380 1196 382C1236 384 1262 404 1262 440Z" fill="#f0a04b" />
          <path d="M1134 440C1126 402 1158 380 1196 382C1170 392 1158 412 1160 440Z" fill="#d98232" />
          <path d="M1176 384l4 16M1194 382l2 17M1212 385l0 15M1146 404l14 6M1139 420l16 3" stroke="#b9651f" strokeWidth="6" strokeLinecap="round" />
        </g>
        <path d="M1204 440C1200 430 1208 424 1218 426L1262 430V440Z" fill="#fff6e6" />
        <g className="cafe-cat-head">
          <path d="M1214 398L1210 368L1232 382ZM1276 398L1282 368L1260 382Z" fill="#e08a35" />
          <path d="M1217 388L1215 376L1226 384ZM1273 388L1277 376L1266 384Z" fill="#ffb9a6" />
          <path d="M1208 412C1206 388 1224 378 1246 378C1268 378 1286 388 1284 412C1282 432 1266 440 1246 440C1226 440 1210 432 1208 412Z" fill="#f0a04b" />
          <path d="M1246 378V392M1236 379l3 11M1256 379l-3 11M1210 410h10M1211 420l9 -2M1283 410h-10M1282 420l-9 -2" stroke="#b9651f" strokeWidth="4.600" strokeLinecap="round" />
          <path d="M1230 426C1230 416 1238 414 1246 418C1254 414 1262 416 1262 426C1262 436 1254 440 1246 440C1238 440 1230 436 1230 426Z" fill="#fff6e6" />
          <path d="M1242 419h8l-4 5Z" fill="#d9605a" />
          <path d="M1246 424v4q-5 6 -10 1M1246 428q5 6 10 1" stroke="#7a4a2b" strokeWidth="2.400" fill="none" strokeLinecap="round" />
          <path d="M1226 424L1204 420M1226 429L1206 432M1266 424L1288 420M1266 429L1286 432" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".85" />
          {awake ? (
            <g className="cafe-blink">
              <ellipse cx="1231" cy="408" rx="6.500" ry="7" fill="#2f6b3c" />
              <ellipse cx="1261" cy="408" rx="6.500" ry="7" fill="#2f6b3c" />
              <ellipse cx="1231" cy="408" rx="2.800" ry="6" fill="#16202a" />
              <ellipse cx="1261" cy="408" rx="2.800" ry="6" fill="#16202a" />
              <circle cx="1233" cy="405" r="1.800" fill="#fff" />
              <circle cx="1263" cy="405" r="1.800" fill="#fff" />
            </g>
          ) : (
            <path d="M1224 408q7 7 14 0M1254 408q7 7 14 0" stroke="#7a3d12" strokeWidth="3.400" fill="none" strokeLinecap="round" />
          )}
        </g>
      </Layer>
    </>
  );
}

/** What the cat thinks of being stroked. */
export function Hearts() {
  return (
    <>
      {[
        [1214, 356, 1, 0],
        [1262, 348, 0.72, 0.35],
        [1180, 350, 0.6, 0.6],
      ].map(([x, y, k, delay]) => (
        <Layer key={x} box={[x! - 16, y! - 16, 32, 32]} className="cafe-heart" style={{ animationDelay: `${delay}s` }}>
          <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 13C-16 2 -13 -12 -5 -12C-2 -12 0 -9 0 -7C0 -9 2 -12 5 -12C13 -12 16 2 0 13Z" fill="#e5533c" />
        </Layer>
      ))}
    </>
  );
}

export function Lamp({ x, drop, delay }: { x: number; drop: number; delay: number }) {
  return (
    <>
      <Layer box={[x - 300, drop - 210, 600, 600]} className="cafe-light">
        <circle cx={x} cy={drop + 90} r="290" fill="url(#cafe-glow)" />
      </Layer>
      <Layer box={[x - 80, -160, 160, drop + 300]} className="cafe-lamp" style={{ animationDelay: `${delay}s` }}>
        <path d={`M${x} -160V${drop}`} stroke="#2a1f24" strokeWidth="4" />
        <circle cx={x} cy={drop + 62} r="15" fill="var(--bulb)" />
        <path d={`M${x - 14} ${drop - 2}h28l6 16h-40Z`} fill="#c99a3c" />
        <path d={`M${x - 62} ${drop + 58}C${x - 60} ${drop + 24} ${x - 30} ${drop + 10} ${x} ${drop + 10}C${x + 30} ${drop + 10} ${x + 60} ${drop + 24} ${x + 62} ${drop + 58}Z`} fill="var(--lamp)" />
        <path d={`M${x + 8} ${drop + 18}C${x + 34} ${drop + 22} ${x + 48} ${drop + 36} ${x + 50} ${drop + 50}`} stroke="#fff" strokeOpacity=".4" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d={`M${x - 64} ${drop + 56}h128v7h-128Z`} fill="var(--lamp-2)" />
      </Layer>
    </>
  );
}

/** The top of the long bar everybody sits at. */
export function Counter() {
  return (
    <Layer box={[0, 508, 1600, 54]}>
      <rect x="0" y="516" width="1600" height="22" fill="var(--wood-3)" />
      <path d="M0 524H180M240 529H520M610 522H840M900 530H1180M1240 523H1420M1470 529H1600" stroke="var(--wood-2)" strokeWidth="2.600" strokeLinecap="round" opacity=".7" />
      <rect x="0" y="536" width="1600" height="26" fill="var(--wood-2)" />
      <path d="M0 546H310M360 552H700M760 545H1010M1090 553H1400M1450 546H1600" stroke="var(--wood-1)" strokeWidth="2.600" strokeLinecap="round" opacity=".6" />
      <rect x="0" y="536" width="1600" height="3.500" fill="#fff" opacity=".28" />
    </Layer>
  );
}

export function Steam({ x, y, size = 1, delay = 0 }: { x: number; y: number; size?: number; delay?: number }) {
  return (
    <Layer box={[x - 40 * size, y - 110 * size, 80 * size, 110 * size]} className="cafe-steam" style={{ animationDelay: `${delay}s` }}>
      <g transform={`translate(${x} ${y}) scale(${size})`} stroke="#fff" fill="none" strokeLinecap="round">
        <path d="M-12 -4C-28 -24 4 -38 -10 -62C-18 -76 -8 -88 -4 -96" strokeWidth="8" opacity=".75" />
        <path d="M14 -2C2 -20 28 -32 16 -54C10 -66 18 -74 20 -80" strokeWidth="6" opacity=".55" />
      </g>
    </Layer>
  );
}

/** The red coffee machine at the left end of the bar. */
export function Machine() {
  return (
    <>
      <Layer box={[56, 318, 300, 214]}>
        <ellipse cx="200" cy="525" rx="146" ry="7" fill="#000" opacity=".2" />
        {/* cups warming on top */}
        {[
          [104, 352, '#fffaf0'],
          [146, 352, '#ffc53d'],
          [188, 352, '#fffaf0'],
          [125, 332, '#fffaf0'],
          [167, 332, '#15686a'],
        ].map(([x, y, c]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
            <path d="M0 0H36L31 -17C30 -20 28 -21 25 -21H11C8 -21 6 -20 5 -17Z" fill={c as string} />
            <path d="M0 0H10L12 -21C8 -21 6 -20 5 -17Z" fill="#1f2c63" opacity=".16" />
          </g>
        ))}
        {/* milk jug */}
        <path d="M292 328C308 326 308 346 290 346" stroke="#9fabc0" strokeWidth="5" fill="none" />
        <path d="M250 316L258 322H292L296 352H252L256 330Z" fill="#dfe6ef" />
        <path d="M250 316L258 322H268L266 352H252L256 330Z" fill="#aab6c9" />
        <rect x="88" y="352" width="226" height="16" rx="4" fill="#e7ecf3" />
        <rect x="88" y="361" width="226" height="7" fill="#9fabc0" />
        <path d="M84 384C84 374 90 368 100 368H302C312 368 318 374 318 384V434H84Z" fill="var(--red)" />
        <path d="M84 384C84 374 90 368 100 368H122V434H84Z" fill="var(--red-2)" />
        <path d="M112 384H290" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
        <rect x="84" y="434" width="234" height="58" fill="#332430" />
        <rect x="84" y="434" width="234" height="10" fill="#000" opacity=".3" />
        <rect x="74" y="490" width="254" height="32" rx="4" fill="#e7ecf3" />
        <rect x="74" y="490" width="254" height="9" fill="#fff" />
        <path d="M92 506H310" stroke="#9fabc0" strokeWidth="5" strokeDasharray="12 7" />
        {/* gauge */}
        <circle cx="201" cy="406" r="21" fill="#e7ecf3" />
        <circle cx="201" cy="406" r="16" fill="#fffdf6" />
        <path d="M190 412a12 12 0 0 1 3 -14M212 412a12 12 0 0 0 -3 -14" stroke="#1f2c63" strokeWidth="2.600" fill="none" />
        <g className="cafe-needle">
          <path d="M201 408V395" stroke="#d8402c" strokeWidth="3.200" strokeLinecap="round" />
        </g>
        <circle cx="244" cy="402" r="6" fill="#ffcf4d" className="cafe-led" />
        <circle cx="264" cy="402" r="6" fill="#8fe0a8" />
        <rect x="108" y="398" width="58" height="16" rx="8" fill="#fffaf0" />
        <path d="M118 406h38" stroke="#d8402c" strokeWidth="4" strokeLinecap="round" strokeDasharray="14 5" />
        {/* two groups, each with its handle and a small cup */}
        {[136, 236].map((x) => (
          <g key={x}>
            <path d={`M${x - 4} 430h40v14h-40Z`} fill="#c6cfdd" />
            <path d={`M${x} 444h32v9h-32Z`} fill="#8f9bb2" />
            <path d={`M${x + 11} 453h10v8h-10Z`} fill="#6c7690" />
            <circle cx={x + 16} cy="449" r="8.500" fill="var(--wood-2)" />
            <path d={`M${x + 3} 472h26l-3 15c-1 3 -3 4 -6 4h-8c-3 0 -5 -1 -6 -4Z`} fill="#fffaf0" />
          </g>
        ))}
        <path d="M318 402C338 404 342 424 340 448L336 476" stroke="#c6cfdd" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M318 396h14" stroke="#332430" strokeWidth="10" strokeLinecap="round" />
      </Layer>
      <Layer box={[146, 458, 12, 18]} className="cafe-pour">
        <path d="M149.500 459V473M154.500 459V473" stroke="#6d4028" strokeWidth="2.600" strokeLinecap="round" />
      </Layer>
    </>
  );
}

const CAKES: ReactNode[] = [
  // strawberry shortcake
  <g key="0">
    <path d="M410 480V450C410 444 414 440 420 440H492C498 440 502 444 502 450V480Z" fill="#fff6ea" />
    <path d="M410 462H502" stroke="#f0a3a0" strokeWidth="7" />
    <path d="M410 470H502V480H410Z" fill="#f3cf9a" />
    <path d="M406 446C406 436 414 432 424 432H488C498 432 506 436 506 446C500 454 494 446 486 450C478 456 472 446 462 450C452 456 446 446 436 450C426 456 416 450 406 446Z" fill="#fff" />
    {[424, 446, 468, 490].map((x) => (
      <g key={x}>
        <path d={`M${x - 9} 426C${x - 9} 418 ${x + 9} 418 ${x + 9} 426C${x + 8} 434 ${x + 3} 438 ${x} 438C${x - 3} 438 ${x - 8} 434 ${x - 9} 426Z`} fill="#e23b3b" />
        <path d={`M${x - 6} 420l6 -5l6 5`} stroke="#3f8b52" strokeWidth="3.400" fill="none" strokeLinecap="round" />
      </g>
    ))}
  </g>,
  // chocolate cake
  <g key="1">
    <path d="M410 480V446H502V480Z" fill="#6b3b28" />
    <path d="M410 456H502M410 469H502" stroke="#c98b5e" strokeWidth="4.600" />
    <path d="M404 446C404 436 412 430 424 430H488C500 430 508 436 508 446V452C504 458 500 452 498 448C494 462 486 462 484 448C480 456 474 456 470 448C466 464 456 464 454 448C448 456 442 456 440 448C436 460 428 460 426 448C420 456 408 460 404 452Z" fill="#43221a" />
    {[428, 456, 484].map((x) => (
      <path key={x} d={`M${x - 9} 431C${x - 9} 422 ${x - 3} 418 ${x} 412C${x + 3} 418 ${x + 9} 422 ${x + 9} 431Z`} fill="#fff6ea" />
    ))}
    <circle cx="456" cy="411" r="6" fill="#d8402c" />
  </g>,
  // matcha roll
  <g key="2">
    <path d="M424 480C404 480 402 436 428 434H486C512 434 512 480 488 480Z" fill="#8cb255" />
    <circle cx="431" cy="457" r="23" fill="#a8cc6e" />
    <path d="M431 457m-15 0a15 15 0 1 1 15 15c-8 0 -11 -6 -11 -12c0 -7 6 -11 11 -10c6 1 7 9 1 9" stroke="#fffdf0" strokeWidth="6" fill="none" strokeLinecap="round" />
    <path d="M462 438l4 40M478 438l4 40M494 441l2 32" stroke="#6f963d" strokeWidth="3" opacity=".7" />
    <path d="M456 432c8 -6 30 -6 40 2" stroke="#fff" strokeOpacity=".5" strokeWidth="5" fill="none" strokeLinecap="round" />
  </g>,
  // macarons
  <g key="3">
    {[
      [424, 470, '#f4a3b6'],
      [456, 470, '#9fd3c0'],
      [488, 470, '#f7d06b'],
      [440, 450, '#b99be0'],
      [472, 450, '#f4a3b6'],
      [456, 430, '#f7b27c'],
    ].map(([x, y, c]) => (
      <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
        <path d="M-15 -1C-15 -10 15 -10 15 -1ZM-15 3C-15 11 15 11 15 3Z" fill={c as string} />
        <path d="M-14 1H14" stroke="#fffaf0" strokeWidth="4.600" />
        <path d="M-8 -5q6 -3 12 -1" stroke="#fff" strokeOpacity=".7" strokeWidth="2.400" fill="none" strokeLinecap="round" />
      </g>
    ))}
  </g>,
];

/** The cake of the day under its glass dome. */
export function CakeStand({ kind }: { kind: number }) {
  return (
    <Layer box={[376, 380, 160, 148]}>
      <ellipse cx="456" cy="523" rx="52" ry="6" fill="#000" opacity=".2" />
      <path d="M446 490H466L470 514H442Z" fill="#dfe6ef" />
      <path d="M424 514H488C492 514 494 518 494 522H418C418 518 420 514 424 514Z" fill="#f4f7fb" />
      <path d="M384 482H528L516 494H396Z" fill="#dfe6ef" />
      <rect x="380" y="477" width="152" height="8" rx="4" fill="#fff" />
      {CAKES[kind % CAKES.length]}
      <path d="M392 478V446C392 412 420 398 456 398C492 398 520 412 520 446V478Z" fill="#dff3ff" opacity=".24" />
      <path d="M392 478V446C392 412 420 398 456 398C492 398 520 412 520 446V478" stroke="#fff" strokeWidth="3.600" strokeOpacity=".85" fill="none" />
      <path d="M404 462V446C404 428 412 418 424 412" stroke="#fff" strokeWidth="6" strokeOpacity=".8" fill="none" strokeLinecap="round" />
      <path d="M451 398h10v-5h-10Z" fill="#c99a3c" />
      <circle cx="456" cy="388" r="7.500" fill="#e0b655" />
    </Layer>
  );
}

/**
 * Cà phê phin: the glass fills drop by drop as the tasks of the day are done (`part` from 0 to 1).
 */
export function Phin({ part }: { part: number }) {
  const full = 46;
  const level = Math.round(full * Math.max(0, Math.min(1, part)));
  const top = 514 - 10 - level;
  return (
    <>
      <Layer box={[586, 388, 116, 140]}>
        <ellipse cx="644" cy="523" rx="46" ry="6" fill="#000" opacity=".2" />
        <path d="M610 446H678L672 514C671.500 519 668 522 663 522H625C620 522 616.500 519 616 514Z" fill="#eaf6ff" opacity=".38" />
        {/* condensed milk first, the coffee on top of it */}
        <path d="M615.600 504H672.400L671.500 513C671 517.500 668 520 664 520H624C620 520 617 517.500 616.500 513Z" fill="#fff3d9" />
        {level > 0 && <path className="cafe-level" d={`M${615.600 - level * 0.085} ${top}H${672.400 + level * 0.085}L672.400 504H615.600Z`} fill="#5b3120" />}
        {level > 0 && <path d={`M${616 - level * 0.085} ${top}H${672 + level * 0.085}`} stroke="#8d5636" strokeWidth="3.400" />}
        <path d="M610 446H678L672 514C671.500 519 668 522 663 522H625C620 522 616.500 519 616 514Z" stroke="#fff" strokeWidth="3" strokeOpacity=".8" fill="none" />
        <path d="M619 458L623 500" stroke="#fff" strokeWidth="5" strokeOpacity=".7" strokeLinecap="round" />
        {/* the filter */}
        <path d="M596 440H692L684 449H604Z" fill="#aeb9cb" />
        <path d="M596 440H692V443H596Z" fill="#f2f6fb" />
        <path d="M614 410H674L670 440H618Z" fill="#c6d0de" />
        <path d="M614 410H632L634 440H618Z" fill="#9aa7bd" />
        <path d="M654 416L652 434" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />
        <path d="M608 404H680V411H608Z" fill="#e4eaf2" />
        <path d="M612 404C616 397 628 394 644 394C660 394 672 397 676 404Z" fill="#b9c4d5" />
        <circle cx="644" cy="392" r="5" fill="#3a2420" />
      </Layer>
      {part < 1 && (
        <Layer box={[640, 448, 8, 10]} className="cafe-drip" style={{ '--fall': Math.max(0, top - 454) } as CSSProperties}>
          <path d="M644 448C647 452 648 454 647.500 456C647 458 641 458 640.500 456C640 454 641 452 644 448Z" fill="#5b3120" />
        </Layer>
      )}
    </>
  );
}

/** Daisies in a bottle; their colour goes with the day. */
export function Daisies({ kind }: { kind: number }) {
  const petals = ['#ffffff', '#ffd1dc', '#ffe08a', '#ffffff', '#e5d4ff'][kind % 5]!;
  return (
    <Layer box={[1046, 372, 96, 156]} className="cafe-daisies">
      <ellipse cx="1092" cy="523" rx="24" ry="5" fill="#000" opacity=".2" />
      <path d="M1090 470C1088 440 1078 424 1070 408M1092 470C1092 440 1094 416 1094 396M1095 470C1098 444 1108 430 1116 420" stroke="#3f8b52" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M1084 446C1074 444 1068 438 1066 430C1076 430 1082 436 1086 444ZM1100 442C1108 440 1114 434 1116 428" fill="#4f9d61" />
      {[
        [1068, 404, 1],
        [1094, 390, 1.15],
        [1118, 416, 0.95],
      ].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} cx="0" cy="-10" rx="4.200" ry="8" fill={petals} transform={`rotate(${i * 40})`} />
          ))}
          <circle r="5.600" fill="#f2b21f" />
        </g>
      ))}
      <path d="M1082 466H1102V478C1110 484 1112 492 1112 502V514C1112 519 1109 522 1104 522H1080C1075 522 1072 519 1072 514V502C1072 492 1074 484 1082 478Z" fill="#8fd0c8" opacity=".85" />
      <path d="M1073 500H1111V514C1111 519 1108 521 1104 521H1080C1076 521 1073 519 1073 514Z" fill="#5fb3ab" opacity=".8" />
      <path d="M1080 490V510" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
      <rect x="1080" y="462" width="24" height="7" rx="3" fill="#c9efe9" />
    </Layer>
  );
}
