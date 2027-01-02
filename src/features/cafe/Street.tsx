import type { Light, Weather } from '@/lib/cafe/types';
import { Layer, Pane, type Box } from './stage';

/** The glass of the window; its top corners are quarter ellipses of 209 × 150, in cafe.css too. */
export const GLASS: Box = [1136, 50, 418, 390];

/** A window with green shutters, lit in the evening. */
function Shutters({ x, y, w = 30, h = 50, arch = true }: { x: number; y: number; w?: number; h?: number; arch?: boolean }) {
  const s = w * 0.46;
  const slats = Array.from({ length: Math.floor(h / 7) - 1 }, (_, i) => `M${x - s + 2} ${y + 7 + i * 7}h${s - 4}M${x + w + 2} ${y + 7 + i * 7}h${s - 4}`).join('');
  return (
    <g>
      {arch && <path d={`M${x - 3} ${y + 1}a${w / 2 + 3} 11 0 0 1 ${w + 6} 0Z`} fill="var(--trim)" />}
      <rect x={x} y={y} width={w} height={h} fill="var(--lit)" />
      <path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.42}h${w}`} stroke="var(--trim)" strokeWidth="2.400" />
      <path d={`M${x - s} ${y}h${s}v${h}h${-s}ZM${x + w} ${y}h${s}v${h}h${-s}Z`} fill="var(--shutter)" />
      <path d={slats} stroke="var(--shutter-2)" strokeWidth="2" />
      <rect x={x - s - 2} y={y + h} width={w + 2 * s + 4} height="5" fill="var(--trim)" />
    </g>
  );
}

function Balcony({ x, y, w, plants = true }: { x: number; y: number; w: number; plants?: boolean }) {
  const bars = Array.from({ length: Math.round(w / 8) }, (_, i) => `M${x + 4 + i * ((w - 8) / (Math.round(w / 8) - 1))} ${y}v18`).join('');
  return (
    <g>
      <path d={bars} stroke="var(--iron)" strokeWidth="1.800" />
      <path d={`M${x} ${y}h${w}`} stroke="var(--iron)" strokeWidth="3" />
      {plants && (
        <>
          <path d={`M${x + 6} ${y + 18}c-4 -12 4 -20 10 -18c6 -6 14 2 10 18Z`} fill="var(--leaf)" />
          <circle cx={x + 11} cy={y + 5} r="3" fill="#ff7d8c" />
          <circle cx={x + 20} cy={y + 9} r="3" fill="#ffd25e" />
          <path d={`M${x + w - 24} ${y + 18}c-3 -10 2 -16 8 -15c6 -5 12 3 9 15Z`} fill="var(--leaf-2)" />
        </>
      )}
      <rect x={x - 3} y={y + 18} width={w + 6} height="5" fill="var(--trim)" />
    </g>
  );
}

/** An old street of Hà Nội: a yellow house with green shutters, narrow tube houses, wires and a big tree. */
function Houses() {
  return (
    <>
      <g fill="var(--far)">
        <path d="M1130 300V214h34v-20h40v34h30v-52h26v-16h8v16h26v66h34v-40h44v24h30v-44h40v50h34v-30h40v100Z" />
      </g>
      {/* the yellow house */}
      <rect x="1126" y="206" width="186" height="206" fill="var(--house)" />
      <path d="M1126 206h22v206h-22Z" fill="var(--house-2)" opacity=".6" />
      <path d="M1116 206L1138 172H1300L1322 206Z" fill="var(--roof)" />
      <path d="M1124 194H1314M1131 183H1307" stroke="var(--roof-2)" strokeWidth="2.500" />
      <rect x="1118" y="203" width="202" height="8" fill="var(--trim)" />
      <rect x="1120" y="298" width="196" height="7" fill="var(--trim)" />
      <Shutters x={1152} y={230} />
      <Shutters x={1204} y={230} />
      <Shutters x={1256} y={230} />
      {/* the flower shop under it */}
      <rect x="1138" y="330" width="160" height="82" fill="var(--shop)" />
      <path d="M1146 338h62v60h-62ZM1216 338h32v74h-32ZM1256 338h36v60h-36Z" fill="var(--lit)" />
      <path d="M1146 338h62v60h-62ZM1216 338h32v74h-32ZM1256 338h36v60h-36ZM1177 338v60" fill="none" stroke="var(--trim)" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${1130 + i * 15} 306h15v20a7.500 7.500 0 0 1 -15 0Z`} fill={i % 2 ? '#fffaf0' : 'var(--awning)'} />
      ))}
      <path d="M1130 306h180v5h-180Z" fill="#000" opacity=".12" />
      {[
        [1150, '#ff7d8c', '#ffb3bd'],
        [1172, '#ffd25e', '#fff0b8'],
        [1194, '#c79bf0', '#e6d2ff'],
        [1268, '#ff9a5c', '#ffd1b0'],
        [1288, '#fff', '#ffe9a8'],
      ].map(([x, a, b]) => (
        <g key={x as number} transform={`translate(${x} 412)`}>
          <path d="M-8 -12C-14 -24 -4 -32 0 -28C6 -34 14 -24 8 -12Z" fill="var(--leaf-2)" />
          <g fill={a as string}>
            <circle cx="-6" cy="-24" r="4.500" />
            <circle cx="5" cy="-27" r="4.500" />
            <circle cx="0" cy="-18" r="4.500" />
          </g>
          <circle cx="8" cy="-20" r="3.600" fill={b as string} />
          <path d="M-9 -14H9L7 0H-7Z" fill="var(--tin)" />
        </g>
      ))}
      {/* a tube house, pink */}
      <rect x="1320" y="120" width="84" height="292" fill="var(--pink)" />
      <path d="M1320 120h12v292h-12Z" fill="var(--pink-2)" />
      <path d="M1314 112h96v9h-96Z" fill="var(--trim)" />
      <path d="M1378 88h22v24h-22ZM1381 84h16" fill="var(--tin)" stroke="var(--iron)" strokeWidth="2" />
      <path d="M1334 112v-16h26v16M1340 96v-6h14v6" stroke="var(--iron)" strokeWidth="2.400" fill="none" />
      {[140, 212, 284].map((y, i) => (
        <g key={y}>
          <rect x="1338" y={y} width="48" height="46" fill={i === 1 ? 'var(--lit-2)' : 'var(--lit)'} />
          <path d={`M1338 ${y}h48v46h-48ZM1362 ${y}v46`} fill="none" stroke="var(--trim)" strokeWidth="3" />
          <Balcony x={1330} y={y + 34} w={64} plants={i !== 2} />
        </g>
      ))}
      <rect x="1332" y="352" width="60" height="60" fill="var(--iron)" />
      <path d="M1332 360h60M1332 370h60M1332 380h60M1332 390h60M1332 400h60" stroke="#fff" strokeOpacity=".16" strokeWidth="3" />
      <path d="M1328 340h68l6 12h-80Z" fill="var(--awning-2)" />
      {/* and a blue one */}
      <rect x="1412" y="164" width="92" height="248" fill="var(--blue)" />
      <path d="M1412 164h12v248h-12Z" fill="var(--blue-2)" />
      <path d="M1406 156h104v9h-104Z" fill="var(--trim)" />
      <Shutters x={1446} y={184} w={28} h={44} arch={false} />
      <Shutters x={1446} y={256} w={28} h={44} arch={false} />
      <path d="M1426 330h66v82h-66Z" fill="var(--lit-2)" />
      <path d="M1426 330h66v82h-66ZM1459 330v82M1426 356h66" fill="none" stroke="var(--trim)" strokeWidth="3" />
      <path d="M1418 316h82v14h-82Z" fill="var(--sign)" />
      <path d="M1428 323h34M1470 323h20" stroke="#fffaf0" strokeWidth="4" strokeLinecap="round" />
      {/* wires, as in every old street */}
      <path d="M1120 150C1230 186 1360 184 1580 128M1120 162C1240 200 1380 196 1580 142M1120 140C1250 168 1400 168 1580 112" stroke="var(--iron)" strokeWidth="1.800" fill="none" opacity=".8" />
      <g fill="var(--iron)">
        <path d="M1232 166c4 -9 13 -9 15 -2l7 -1l-5 5c-2 6 -12 7 -17 -2Z" />
        <path d="M1254 169c4 -9 13 -9 15 -2l7 -1l-5 5c-2 6 -12 7 -17 -2Z" />
        <path d="M1300 168c-4 -9 -13 -9 -15 -2l-7 -1l5 5c2 6 12 7 17 -2Z" />
      </g>
      {/* pavement and road */}
      <rect x="1120" y="410" width="460" height="14" fill="var(--walk)" />
      <rect x="1120" y="423" width="460" height="30" fill="var(--road)" />
    </>
  );
}

function Tree() {
  return (
    <>
      <path d="M1524 414C1530 360 1520 320 1512 270L1530 262C1536 310 1544 360 1546 414Z" fill="var(--bark)" />
      <path d="M1522 300C1508 280 1490 270 1474 262M1530 290C1540 272 1552 262 1566 256" stroke="var(--bark)" strokeWidth="8" fill="none" strokeLinecap="round" />
      <g className="cafe-tree">
        <g fill="var(--leaf-2)">
          <circle cx="1470" cy="226" r="34" />
          <circle cx="1504" cy="190" r="46" />
          <circle cx="1556" cy="176" r="50" />
          <circle cx="1560" cy="236" r="44" />
          <circle cx="1514" cy="244" r="36" />
        </g>
        <g fill="var(--leaf)">
          <circle cx="1484" cy="210" r="26" />
          <circle cx="1520" cy="172" r="36" />
          <circle cx="1564" cy="164" r="32" />
          <circle cx="1548" cy="216" r="28" />
        </g>
        <path d="M1474 200q10 -12 22 -6M1508 156q14 -14 30 -4M1540 206q10 -10 22 -4M1496 232q10 -8 20 0M1540 150q8 -10 20 -8" stroke="var(--leaf-3)" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    </>
  );
}

const Wheel = ({ x, r = 20 }: { x: number; r?: number }) => (
  <g transform={`translate(${x} 0)`}>
    <g className="cafe-wheel">
      <circle r={r} fill="none" stroke="#2a2b3d" strokeWidth="3.600" />
      <path d={`M${-r} 0H${r}M0 ${-r}V${r}M${-r * 0.7} ${-r * 0.7}L${r * 0.7} ${r * 0.7}M${r * 0.7} ${-r * 0.7}L${-r * 0.7} ${r * 0.7}`} stroke="#8d93a8" strokeWidth="1.300" />
    </g>
  </g>
);

/** The flower seller on her bicycle, going right. */
function FlowerBike() {
  return (
    <g transform="translate(60 92)">
      <Wheel x={0} />
      <Wheel x={74} />
      <path d="M0 0L24 -30H58L74 0M24 -30L36 0H0M36 0L58 -30M58 -30L54 -42H64M24 -30L21 -38H13M21 -38H29" stroke="#c9382b" strokeWidth="3.600" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* flowers on both sides of the back wheel */}
      <path d="M-30 -34H12L6 -12H-24Z" fill="#b98047" />
      <path d="M-30 -34H12M-28 -27H10M-26 -19H8" stroke="#8a5a2c" strokeWidth="2" />
      <path d="M-38 -38C-36 -62 10 -64 18 -38Z" fill="#3f8b52" />
      {[
        [-32, -44, '#ff6f83'],
        [-22, -54, '#ffd25e'],
        [-10, -58, '#ff6f83'],
        [2, -54, '#fff'],
        [12, -46, '#ffd25e'],
        [-16, -44, '#fff'],
        [-2, -44, '#ff9a5c'],
        [-26, -36, '#fff'],
        [8, -37, '#ff6f83'],
        [-10, -35, '#ffd25e'],
      ].map(([x, y, c]) => (
        <circle key={`${x}${y}`} cx={x as number} cy={y as number} r="6" fill={c as string} />
      ))}
      <path d="M34 -40C30 -28 40 -24 44 -14L38 -2" stroke="#23305f" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 -40C22 -62 30 -72 40 -72C48 -72 50 -60 46 -40Z" fill="#f4a6b8" />
      <path d="M42 -64C48 -54 54 -50 60 -44" stroke="#f4a6b8" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="42" cy="-80" r="9" fill="#e8b48c" />
      <path d="M18 -82L43 -104L66 -80C54 -76 30 -76 18 -82Z" fill="#f3e2b3" />
      <path d="M18 -82L43 -104L40 -77.500C30 -78 24 -80 18 -82Z" fill="#dcc283" />
    </g>
  );
}

/** Two people on a scooter, going left. */
function Scooter() {
  return (
    <g transform="translate(70 92)">
      <circle cx="-34" cy="0" r="15" fill="#23243a" />
      <circle cx="-34" cy="0" r="6" fill="#c8cedd" />
      <circle cx="36" cy="0" r="15" fill="#23243a" />
      <circle cx="36" cy="0" r="6" fill="#c8cedd" />
      <path d="M-46 -6C-46 -18 -38 -24 -30 -24L-24 -44L-16 -42L-20 -14H6C8 -32 20 -38 36 -38C50 -38 56 -28 54 -12L44 -8H-20L-34 -4Z" fill="#39a59a" />
      <path d="M6 -14C8 -32 20 -38 36 -38C46 -38 52 -32 54 -24C40 -26 24 -24 18 -8L6 -8Z" fill="#2a827a" />
      <path d="M-28 -48L-14 -46" stroke="#23243a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="-27" cy="-38" r="4" fill="#ffe38a" />
      <path d="M2 -42H46V-36H4Z" fill="#23243a" />
      <path d="M8 -38L-4 -22L-8 -10" stroke="#3b4570" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 -40C2 -62 8 -74 18 -72C28 -70 28 -54 24 -40Z" fill="#f5f0e6" />
      <path d="M10 -64C2 -58 -8 -54 -16 -48" stroke="#f5f0e6" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="12" cy="-82" r="10" fill="#e8b48c" />
      <path d="M0 -84C0 -98 24 -100 25 -82Z" fill="#e4572e" />
      <path d="M28 -40C26 -58 30 -70 40 -68C50 -66 48 -50 46 -40Z" fill="#7d5bb0" />
      <circle cx="36" cy="-76" r="9" fill="#f0c19a" />
      <path d="M42 -72C48 -66 50 -56 46 -48" stroke="#2a1f24" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M25 -78C26 -91 47 -92 47 -76Z" fill="#ffc53d" />
    </g>
  );
}

/** Someone under an umbrella, for the rainy days. */
function Umbrella() {
  return (
    <g transform="translate(40 110)">
      <path d="M-4 -34L-10 0M4 -34L12 -2" stroke="#2c3566" strokeWidth="8" strokeLinecap="round" className="cafe-walk" />
      <path d="M-13 -32C-15 -58 -8 -68 2 -68C12 -68 15 -56 13 -32Z" fill="#f2b838" />
      <circle cx="2" cy="-76" r="9" fill="#e8b48c" />
      <path d="M-7 -78C-8 -90 12 -90 11 -76C6 -82 0 -82 -7 -78Z" fill="#2a1f24" />
      <path d="M8 -58L14 -100" stroke="#3a3a4a" strokeWidth="2.600" />
      <path d="M-24 -88C-18 -116 42 -118 50 -86C42 -92 34 -92 27 -87C20 -93 10 -94 2 -88C-6 -94 -16 -94 -24 -88Z" fill="#d8402c" />
      <path d="M-24 -88C-18 -106 0 -112 13 -111C4 -104 0 -96 2 -88C-6 -94 -16 -94 -24 -88Z" fill="#b22f20" />
    </g>
  );
}

/** What can be seen through the window. */
export function Street({ light, weather }: { light: Light; weather: Weather }) {
  return (
    <Pane box={GLASS} className="cafe-glass">
      <Layer box={GLASS}>
        <defs>
          <linearGradient id="cafe-sky" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-1)" />
            <stop offset=".62" stopColor="var(--sky-2)" />
          </linearGradient>
        </defs>
        <rect x="1120" y="40" width="450" height="410" fill="url(#cafe-sky)" />
        {light === 'night' ? (
          weather === 'sun' && (
            <>
              <circle cx="1222" cy="112" r="24" fill="#fff3c9" />
              <circle cx="1232" cy="105" r="21" fill="var(--sky-1)" />
              {[
                [1180, 92],
                [1276, 84],
                [1300, 128],
                [1262, 146],
                [1344, 70],
                [1420, 88],
                [1446, 128],
                [1164, 142],
              ].map(([x, y], i) => (
                <circle key={x} cx={x} cy={y} r={i % 3 ? 1.800 : 2.600} fill="#fff" className="cafe-star" style={{ animationDelay: `${i * 0.7}s` }} />
              ))}
            </>
          )
        ) : (
          weather !== 'rain' && <circle cx={light === 'dusk' ? 1288 : 1228} cy={light === 'dusk' ? 176 : light === 'morning' ? 138 : 104} r="27" fill="var(--sun)" />
        )}
      </Layer>
      <Layer box={[1100, 60, 260, 90]} className="cafe-cloud">
        <path d="M1126 118c-8 -22 18 -34 32 -24c8 -22 44 -22 50 0c18 -8 36 6 28 24Z" fill="var(--cloud)" />
      </Layer>
      <Layer box={[1300, 50, 260, 90]} className="cafe-cloud is-late">
        <path d="M1326 104c-6 -18 14 -26 26 -18c8 -18 36 -16 40 2c16 -6 30 4 24 16Z" fill="var(--cloud)" />
      </Layer>
      <Layer box={GLASS}>
        <Houses />
      </Layer>
      <Layer box={GLASS}>
        <Tree />
      </Layer>
      {weather === 'rain' ? (
        <Layer box={[1120, 318, 110, 116]} className="cafe-pass is-walk">
          <svg x="1120" y="318" width="110" height="116" viewBox="0 0 110 116">
            <Umbrella />
          </svg>
        </Layer>
      ) : (
        <Layer box={[1120, 318, 160, 116]} className="cafe-pass is-bike">
          <svg x="1120" y="318" width="160" height="116" viewBox="0 0 160 116">
            <FlowerBike />
          </svg>
        </Layer>
      )}
      <Layer box={[1120, 326, 150, 110]} className="cafe-pass is-scooter">
        <svg x="1120" y="326" width="150" height="110" viewBox="0 0 150 110">
          <Scooter />
        </svg>
      </Layer>
      {weather === 'rain' && <div className="cafe-rain" />}
      <Layer box={GLASS}>
        <path d="M1150 440L1290 50H1342L1202 440ZM1224 440L1364 50H1380L1240 440Z" fill="#fff" opacity="var(--glare)" />
      </Layer>
    </Pane>
  );
}
