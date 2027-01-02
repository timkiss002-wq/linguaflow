import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { SpeakerId } from '@/lib/cafe/types';

/** calm: waiting · talk: saying the sentence · happy: the answer was right · hmm: it was not */
export type Mood = 'calm' | 'talk' | 'happy' | 'hmm';

const INK = '#2a1c22';
const MOUTH = '#7d2733';
const HEAD = 'M-48 -102C-51 -138 -27 -158 4 -158C38 -158 56 -133 54 -101C52 -72 37 -45 9 -36C-9 -31 -28 -38 -38 -55C-45 -69 -47 -85 -48 -102Z';
const SHOULDERS = 'M-128 210C-130 104 -112 52 -66 30C-46 20 -32 14 -25 2L29 2C36 14 50 20 70 30C116 52 132 104 132 210Z';

interface Skin {
  base: string;
  dark: string;
  blush: string;
}

/** Turned a little to the left, towards the speech bubble. (0,0) is the bottom of the neck. */
function Face({ skin, brow = INK, mood, lash = false, age = false, beard = false }: { skin: Skin; brow?: string; mood: Mood; lash?: boolean; age?: boolean; beard?: boolean }) {
  const up = mood === 'happy' ? -3 : mood === 'hmm' ? -5 : 0;
  return (
    <>
      <ellipse cx="-31" cy="-74" rx="11" ry="7.5" fill={skin.blush} opacity=".55" />
      <ellipse cx="24" cy="-73" rx="13" ry="8" fill={skin.blush} opacity=".55" />
      <g className="cafe-eyes">
        <g className="cafe-blink">
          {mood === 'happy' ? (
            <path d="M-37 -93q7.500 -10 15 0M3 -93q8.500 -11 17 0" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
          ) : (
            <>
              <ellipse cx="-29" cy="-95" rx="5" ry="7" fill={INK} />
              <ellipse cx="11" cy="-95" rx="5.600" ry="7.400" fill={INK} />
              <circle cx="-27.300" cy="-98" r="1.900" fill="#fff" />
              <circle cx="13" cy="-98" r="2.100" fill="#fff" />
            </>
          )}
          {lash && mood !== 'happy' && <path d="M-35.500 -99.500q6.500 -6 12 -1M4 -100.500q7.500 -6 14.500 0l3.500 -2.500" stroke={INK} strokeWidth="2.800" fill="none" strokeLinecap="round" />}
        </g>
      </g>
      <path
        d={mood === 'hmm' ? 'M-40 -108q8 -7 17 -6M2 -117q12 -7 23 3' : 'M-40 -108q7 -8 17 -5M1 -114q12 -7 23 4'}
        transform={`translate(0 ${up})`}
        stroke={brow}
        strokeWidth="4.600"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M-13 -92C-17 -84 -23 -78 -20 -74C-18 -71 -13 -71 -9 -72" stroke={skin.dark} strokeWidth="3.600" fill="none" strokeLinecap="round" />
      {age && <path d="M-40 -84q4 4 9 4M4 -82q7 4 14 1M-34 -66q-3 6 0 11M17 -66q4 5 2 11" stroke={skin.dark} strokeWidth="2.200" fill="none" strokeLinecap="round" opacity=".8" />}
      <Mouth mood={mood} beard={beard} />
    </>
  );
}

function Mouth({ mood, beard }: { mood: Mood; beard: boolean }) {
  if (mood === 'talk')
    return (
      <g className="cafe-talk">
        <path d="M-25 -58C-20 -62 -2 -62 4 -58C4 -46 -3 -42 -11 -42C-19 -42 -25 -47 -25 -58Z" fill={MOUTH} />
        <path d="M-22 -58.500C-15 -61 -4 -61 1 -58.500L0 -55H-21Z" fill="#fff" />
      </g>
    );
  if (mood === 'happy')
    return (
      <>
        <path d="M-32 -62C-22 -59 0 -59 11 -63C10 -47 1 -39 -10 -39C-22 -39 -31 -47 -32 -62Z" fill={MOUTH} />
        <path d="M-30 -61.500C-20 -58.500 -1 -58.500 9 -62L6 -54H-27Z" fill="#fff" />
        <path d="M-20 -43q9 -6 19 0q-9 7 -19 0Z" fill="#e0707a" />
      </>
    );
  if (mood === 'hmm') return <path d="M-22 -52q8 -6 15 -1t13 -3" stroke={beard ? '#fff' : MOUTH} strokeWidth="4" fill="none" strokeLinecap="round" />;
  return <path d="M-28 -58q15 14 32 -1" stroke={beard ? '#fff' : MOUTH} strokeWidth="4.200" fill="none" strokeLinecap="round" />;
}

const Neck = ({ skin }: { skin: Skin }) => (
  <>
    <path d="M-25 2C-23 -10 -22 -26 -22 -46L28 -50C27 -26 28 -10 31 2C20 24 -12 26 -25 2Z" fill={skin.base} />
    <path d="M-22 -36C-10 -14 16 -14 28 -40L29 -24C18 6 -8 6 -23 -12Z" fill={skin.dark} opacity=".8" />
  </>
);
const Ear = ({ skin, stud }: { skin: Skin; stud?: ReactNode }) => (
  <>
    <ellipse cx="53" cy="-92" rx="10" ry="14" fill={skin.base} />
    <path d="M51 -99q8 2 4 13" stroke={skin.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
    {stud}
  </>
);

/** Waist-up, head included; the head moves on its own (nods while talking, tilts when unsure). */
function Figure({ body, back, head, front, mood }: { body: ReactNode; back?: ReactNode; head: ReactNode; front?: ReactNode; mood: Mood }) {
  return (
    <g className="cafe-breathe">
      <g transform="translate(0 15)">
        <g className={cn('cafe-head', `is-${mood}`)}>{back}</g>
      </g>
      {body}
      <g transform="translate(0 15)">
        <g className={cn('cafe-head', `is-${mood}`)}>{head}</g>
      </g>
      {front}
    </g>
  );
}

/* ---------- Mia, the barista ---------- */

const MIA: Skin = { base: '#f2c09a', dark: '#d8946c', blush: '#f08c76' };
function Mia({ mood }: { mood: Mood }) {
  const hair = '#3a2420';
  const shine = '#5b3a31';
  return (
    <Figure
      mood={mood}
      back={
        <>
          <circle cx="30" cy="-190" r="28" fill={hair} />
          <path d="M14 -204q14 -12 30 -2M12 -192q18 -10 36 2" stroke={shine} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M-56 -100C-64 -152 -32 -180 6 -180C50 -180 70 -148 66 -100C65 -76 62 -62 54 -50L30 -60L-30 -66Z" fill={hair} />
        </>
      }
      body={
        <>
          <path d={SHOULDERS} fill="#fff4e3" />
          <path d="M-126 152h46M-121 122h42M-112 92h40M-96 64h34M90 60h14M92 84h26" stroke="#c9452f" strokeWidth="9" />
          <path d="M-128 210C-130 104 -112 52 -66 30L-54 210Z" fill="#8a3b52" opacity=".13" />
          <Neck skin={MIA} />
          <path d="M-27 4C-16 34 22 36 33 4L40 10C28 48 -24 46 -35 10Z" fill="#c9452f" />
          <path d="M-62 36L-46 24C-44 62 -42 84 -40 96H46C48 82 50 60 52 24L70 32C78 70 82 104 84 210H-78C-76 110 -72 76 -62 36Z" fill="#15686a" />
          <path d="M-40 96H46" stroke="#0e4f51" strokeWidth="5" />
          <path d="M-62 36L-46 24C-44 62 -42 84 -40 96L-58 210H-78C-76 110 -72 76 -62 36Z" fill="#0e4f51" opacity=".55" />
          <circle cx="-50" cy="44" r="5" fill="#ffcf4d" />
          <circle cx="58" cy="42" r="5" fill="#ffcf4d" />
        </>
      }
      head={
        <>
          <Ear skin={MIA} stud={<circle cx="55" cy="-74" r="5" fill="#ffcf4d" />} />
          <path d={HEAD} fill={MIA.base} />
          <Face skin={MIA} brow="#3a2420" mood={mood} lash />
          <path d="M14 -166C-26 -172 -58 -148 -55 -92C-46 -104 -42 -122 -24 -132C-4 -142 30 -138 44 -116C50 -106 52 -96 52 -88C60 -92 66 -104 65 -118C62 -148 44 -164 14 -166Z" fill={hair} />
          <path d="M-46 -128C-36 -146 -14 -154 10 -152" stroke={shine} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M-52 -138C-36 -172 32 -184 62 -140L66 -124C40 -158 -28 -152 -54 -116Z" fill="#ffc53d" />
          <path d="M58 -146C70 -164 86 -162 88 -152C90 -142 76 -136 62 -138C76 -130 84 -116 76 -110C66 -104 56 -122 56 -136Z" fill="#f2ac1e" />
          <path d="M-40 -140l6 8M-14 -154l4 9M16 -158l1 10M42 -148l-4 9" stroke="#fff3cf" strokeWidth="4" strokeLinecap="round" />
        </>
      }
      front={
        <>
          {/* the sleeve, the forearm and the cup she is holding out */}
          <path d="M78 74C118 84 138 130 128 168C120 190 88 196 62 186L44 168C66 166 84 160 84 146Z" fill="#fff4e3" />
          <path d="M86 84q14 4 26 20M92 112q20 2 34 16M88 142q20 -2 40 10M74 166q14 10 22 20" stroke="#c9452f" strokeWidth="9" fill="none" />
          <path d="M64 188C36 190 12 176 2 158C-4 148 6 140 16 146C30 156 50 160 66 162Z" fill={MIA.base} />
          <g className="cafe-cup">
            <path d="M-44 104H28L22 150C20 160 12 164 2 164H-18C-28 164 -36 160 -38 150Z" fill="#ffffff" />
            <path d="M-44 104H-20L-16 164C-28 164 -36 160 -38 150Z" fill="#cfd9e6" opacity=".7" />
            <path d="M28 114C48 112 48 142 24 142" stroke="#fff" strokeWidth="8" fill="none" />
            <ellipse cx="-8" cy="104" rx="36" ry="8" fill="#7a4a2b" />
            <path d="M-8 110c-9 -3 -13 -7 -9 -10c3 -2 7 -1 9 2c2 -3 6 -4 9 -2c4 3 0 7 -9 10Z" fill="#fbe3bf" />
          </g>
          <path d="M4 150C-6 146 -10 154 -4 160C2 168 14 172 24 170L30 156C20 156 12 154 4 150Z" fill={MIA.base} />
          <path d="M0 158q8 7 18 8" stroke={MIA.dark} strokeWidth="2.600" fill="none" strokeLinecap="round" />
        </>
      }
    />
  );
}

/* ---------- Ben, the baker ---------- */

const BEN: Skin = { base: '#f6c9a8', dark: '#d99873', blush: '#ee7f66' };
function Ben({ mood }: { mood: Mood }) {
  const hair = '#b5552a';
  return (
    <Figure
      mood={mood}
      back={<path d="M-52 -96C-58 -140 -34 -164 6 -164C48 -164 66 -138 62 -92L52 -66L-44 -72Z" fill={hair} />}
      body={
        <>
          <path d={SHOULDERS} fill="#fdfbf5" />
          <path d="M-128 210C-130 104 -112 52 -66 30L-56 210Z" fill="#9db0cf" opacity=".4" />
          <Neck skin={BEN} />
          <path d="M-36 8C-22 30 24 32 42 8L60 24L12 62L-52 26Z" fill="#fdfbf5" />
          <path d="M-36 8L-52 26L10 64L0 40C-16 36 -28 26 -36 8Z" fill="#d8dfeb" />
          <path d="M12 62V210" stroke="#cdd6e6" strokeWidth="4" />
          <circle cx="32" cy="92" r="6" fill="#1f2c63" />
          <circle cx="32" cy="132" r="6" fill="#1f2c63" />
          <circle cx="-14" cy="92" r="6" fill="#1f2c63" />
          <circle cx="-14" cy="132" r="6" fill="#1f2c63" />
        </>
      }
      head={
        <>
          <Ear skin={BEN} />
          <path d={HEAD} fill={BEN.base} />
          <Face skin={BEN} brow={hair} mood={mood} beard />
          <path d="M-50 -88C-50 -52 -40 -14 -2 -8C38 -6 58 -46 58 -96L48 -92C46 -78 38 -72 26 -72C12 -72 -2 -76 -12 -68C-22 -74 -34 -72 -40 -76C-46 -80 -48 -84 -50 -88Z" fill={hair} />
          <path d="M-34 -30q8 14 24 16M2 -14q22 -2 34 -20" stroke="#8f3f1d" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" />
          <g transform="translate(0 2)">
            <Mouth mood={mood} beard />
          </g>
          <path d="M-46 -66C-38 -76 -22 -76 -12 -68C0 -78 18 -76 26 -64C12 -60 -2 -60 -12 -64C-22 -60 -34 -60 -46 -66Z" fill="#c4622f" />
          <g transform="translate(0 -9)">
          <path d="M-60 -126C-62 -146 -50 -160 -34 -164C-38 -192 6 -206 26 -190C52 -196 74 -174 64 -152C68 -142 66 -132 62 -124C22 -142 -24 -142 -60 -126Z" fill="#ffffff" />
          <path d="M-60 -126C-62 -146 -50 -160 -34 -164C-38 -178 -28 -188 -16 -192C-26 -176 -24 -152 -30 -136C-40 -134 -50 -130 -60 -126Z" fill="#cfd9e6" opacity=".8" />
          <path d="M-60 -126C-24 -142 22 -142 62 -124L60 -108C22 -126 -24 -126 -56 -110Z" fill="#dfe6f1" />
          </g>
        </>
      }
      front={
        <>
          {/* a tray of croissants */}
          <path d="M-118 110C-140 140 -138 176 -112 190L-70 186L-76 158Z" fill="#fdfbf5" />
          <path d="M118 110C142 140 140 176 114 190L72 186L78 158Z" fill="#fdfbf5" />
          <path d="M-96 172C-84 156 -60 156 -52 172L-58 190H-92ZM100 172C88 156 64 156 56 172L62 190H96Z" fill={BEN.base} />
          {[-62, -8, 46].map((x, i) => (
            <g key={x} transform={`translate(${x} ${148 - (i === 1 ? 6 : 0)})`}>
              <path d="M-34 22C-38 2 -18 -14 2 -14C24 -14 40 4 36 22C26 12 14 8 2 8C-12 8 -24 12 -34 22Z" fill="#e39a3f" />
              <path d="M-20 -8L-14 10M-4 -14L-2 8M14 -12L12 9M28 -2L22 13" stroke="#b56a22" strokeWidth="4" strokeLinecap="round" />
              <path d="M-26 2C-18 -8 -8 -11 2 -11" stroke="#ffcf83" strokeWidth="4" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M-112 168H116L104 188H-100Z" fill="#9aa9c2" />
          <path d="M-112 168H116L113 174H-108Z" fill="#dbe4f0" />
        </>
      }
    />
  );
}

/* ---------- Rose, who reads the paper ---------- */

const ROSE: Skin = { base: '#f4cdb0', dark: '#d59e80', blush: '#ef8d85' };
function Rose({ mood }: { mood: Mood }) {
  const hair = '#dfe3ea';
  const shade = '#b7bfcd';
  return (
    <Figure
      mood={mood}
      back={<path d="M-58 -78C-84 -90 -78 -126 -62 -134C-66 -164 -34 -184 -12 -178C6 -194 46 -188 52 -168C80 -164 88 -132 74 -116C88 -98 78 -66 56 -62C40 -48 -36 -50 -58 -78Z" fill={shade} />}
      body={
        <>
          <path d={SHOULDERS} fill="#7a4e9c" />
          <path d="M-128 210C-130 104 -112 52 -66 30L-50 210Z" fill="#4c2c69" opacity=".4" />
          <Neck skin={ROSE} />
          <path d="M-42 16C-20 44 26 46 48 16L60 28C48 70 22 86 4 96C-18 84 -46 66 -58 28Z" fill="#f7ead9" />
          <path d="M-40 18C-28 48 30 52 46 18" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeDasharray="0.100 12" fill="none" />
          <path d="M-58 28C-46 66 -18 84 4 96V210M60 28C48 70 22 86 4 96" stroke="#5f3a80" strokeWidth="6" fill="none" />
        </>
      }
      head={
        <>
          <path d={HEAD} fill={ROSE.base} />
          <Face skin={ROSE} brow="#a5adbd" mood={mood} lash age />
          <g fill="none" stroke="#c4351f" strokeWidth="5">
            <circle cx="-29" cy="-94" r="16" fill="#fff" fillOpacity=".22" />
            <circle cx="13" cy="-94" r="18" fill="#fff" fillOpacity=".22" />
            <path d="M-13 -95q4 -4 8 0M31 -96L54 -100" />
          </g>
          <path d="M-46 -104C-70 -112 -66 -142 -48 -146C-46 -170 -12 -176 2 -164C22 -178 54 -164 52 -144C74 -138 78 -108 60 -98C54 -112 44 -122 30 -124C18 -136 -2 -132 -10 -122C-24 -130 -44 -122 -46 -104Z" fill={hair} />
          <path d="M-52 -126q4 -12 16 -12M-22 -156q10 -8 20 2M22 -158q14 -2 18 10M54 -130q10 4 8 16" stroke={shade} strokeWidth="4.500" fill="none" strokeLinecap="round" />
        </>
      }
      front={
        <>
          {/* the morning paper, held open */}
          <path d="M-126 120C-140 150 -138 184 -126 204L-92 196V140ZM132 120C146 150 144 184 132 204L98 196V140Z" fill="#7a4e9c" />
          <path d="M-112 74L4 90L120 74L126 206H-118Z" fill="#fffdf6" />
          <path d="M4 90L120 74L126 206H4Z" fill="#e6e9f0" />
          <path d="M4 90V206" stroke="#c3c9d6" strokeWidth="4" />
          <path d="M-96 92L-10 104" stroke="#1f2c63" strokeWidth="11" />
          <path d="M-97 112L-56 117.500M-97 124L-56 129M-98 136L-56 141M-98 148L-56 152M-99 160L-56 163" stroke="#9aa3b8" strokeWidth="4" />
          <path d="M-44 120L-10 124V166L-45 164Z" fill="#f0a14a" />
          <path d="M-45 164L-34 146L-26 154L-18 140L-10 152V166Z" fill="#15686a" />
          <path d="M18 102L104 90M18 114L106 103M18 126L60 121M18 138L60 134M18 150L60 147M72 120L108 116L110 158L72 158Z" stroke="#aeb6c8" strokeWidth="4" fill="none" />
          <path d="M-122 128C-108 122 -98 128 -98 138C-98 150 -110 154 -122 152ZM130 128C116 122 104 128 104 138C104 150 118 154 130 152Z" fill={ROSE.base} />
        </>
      }
    />
  );
}

/* ---------- Leo, the student ---------- */

const LEO: Skin = { base: '#b0713f', dark: '#86502a', blush: '#d4704a' };
function Leo({ mood }: { mood: Mood }) {
  const hair = '#241a1d';
  return (
    <Figure
      mood={mood}
      back={<path d="M-60 -96C-76 -112 -70 -140 -56 -146C-58 -172 -30 -186 -12 -180C4 -196 40 -190 50 -172C74 -170 84 -142 72 -126C80 -110 74 -92 62 -86Z" fill={hair} />}
      body={
        <>
          <path d={SHOULDERS} fill="#f6b92c" />
          <path d="M-128 210C-130 104 -112 52 -66 30L-50 210Z" fill="#c9821a" opacity=".55" />
          <path d="M-62 32C-52 2 -34 -8 -24 -10L30 -12C44 -6 62 6 68 32C40 62 -32 64 -62 32Z" fill="#d6941f" />
          <Neck skin={LEO} />
          <path d="M-62 32C-46 16 -36 12 -28 4C-18 36 24 38 36 4C46 14 58 20 68 32C44 72 -36 74 -62 32Z" fill="#f6b92c" />
          <path d="M-14 52C-16 76 -14 92 -16 104M20 52C22 72 20 90 22 110" stroke="#fff6dd" strokeWidth="5" strokeLinecap="round" />
        </>
      }
      head={
        <>
          <Ear skin={LEO} />
          <path d={HEAD} fill={LEO.base} />
          <Face skin={LEO} mood={mood} />
          <g fill={LEO.dark} opacity=".7">
            <circle cx="-38" cy="-78" r="1.800" />
            <circle cx="-30" cy="-74" r="1.800" />
            <circle cx="18" cy="-76" r="1.800" />
            <circle cx="28" cy="-79" r="1.800" />
          </g>
          <path d="M-50 -100C-62 -116 -56 -138 -42 -142C-42 -160 -20 -168 -8 -160C4 -172 32 -168 38 -154C56 -156 68 -138 62 -124C68 -112 62 -98 56 -92C52 -108 48 -116 40 -122C28 -118 20 -124 14 -128C2 -118 -10 -122 -16 -128C-26 -118 -40 -118 -50 -100Z" fill={hair} />
          <path d="M-44 -130q6 -10 16 -8M-8 -148q10 -8 18 2M30 -142q12 -2 16 10" stroke="#4b3a40" strokeWidth="4.500" fill="none" strokeLinecap="round" />
          <rect x="-64" y="-118" width="18" height="44" rx="9" fill="#1f2c63" />
          {/* headphones over the hair */}
          <path d="M-58 -98C-66 -160 -30 -196 8 -196C54 -196 78 -156 68 -96" stroke="#e4572e" strokeWidth="11" fill="none" strokeLinecap="round" />
          <rect x="52" y="-122" width="24" height="52" rx="12" fill="#1f2c63" />
          <rect x="58" y="-112" width="8" height="32" rx="4" fill="#5363b5" />
        </>
      }
      front={
        <>
          {/* laptop with stickers */}
          <path d="M-96 92C-96 84 -90 78 -82 78H92C100 78 106 84 106 92L112 208H-102Z" fill="#c8d0df" />
          <path d="M-96 92C-96 84 -90 78 -82 78H-40L-74 208H-102Z" fill="#a9b4c9" />
          <circle cx="6" cy="140" r="17" fill="#1f2c63" />
          <path d="M-2 146C-4 132 8 124 16 132C18 144 8 152 -2 146Z" fill="#ffcf4d" />
          <rect x="44" y="98" width="42" height="24" rx="4" fill="#e4572e" transform="rotate(8 65 110)" />
          <path d="M52 112l8 4l16 -8" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" transform="rotate(4 65 110)" />
          <path d="M-62 108l7 13l14 2l-10 10l3 14l-14 -7l-12 7l2 -14l-10 -10l14 -2Z" fill="#15686a" />
          <circle cx="70" cy="164" r="12" fill="#fff" />
          <path d="M64 164h12M70 158v12" stroke="#e4572e" strokeWidth="4" strokeLinecap="round" />
        </>
      }
    />
  );
}

/* ---------- Anna, on her way to the office ---------- */

const ANNA: Skin = { base: '#eebb92', dark: '#cf8e65', blush: '#ec7f72' };
function Anna({ mood }: { mood: Mood }) {
  const hair = '#1f2233';
  return (
    <Figure
      mood={mood}
      back={<path d="M-58 -98C-66 -152 -32 -180 8 -180C54 -180 74 -146 70 -98C70 -52 84 -6 78 34C50 48 24 34 10 20C-10 36 -44 46 -70 30C-76 -4 -58 -50 -58 -98Z" fill={hair} />}
      body={
        <>
          <path d={SHOULDERS} fill="#dd5b45" />
          <path d="M-128 210C-130 104 -112 52 -66 30L-46 210Z" fill="#8f2c2b" opacity=".4" />
          <Neck skin={ANNA} />
          <path d="M-28 2C-18 24 24 26 34 2L46 16L8 128L-44 18Z" fill="#fff8ec" />
          <path d="M-44 14C-56 22 -66 28 -72 34L-44 112L-62 120L4 208L10 128Z" fill="#c94936" />
          <path d="M46 14C60 20 70 26 76 34L56 112L74 120L10 208L8 128Z" fill="#e9705a" />
          <circle cx="12" cy="176" r="6" fill="#ffcf4d" />
        </>
      }
      head={
        <>
          <Ear skin={ANNA} stud={<circle cx="55" cy="-66" r="10" fill="none" stroke="#ffcf4d" strokeWidth="4" />} />
          <path d={HEAD} fill={ANNA.base} />
          <Face skin={ANNA} brow={hair} mood={mood} lash />
          <path d="M-56 -84C-66 -136 -40 -172 6 -172C50 -172 72 -140 64 -88C60 -74 62 -60 62 -50C54 -66 54 -96 50 -112C30 -112 6 -114 -4 -122C-20 -112 -40 -112 -48 -110C-50 -100 -50 -92 -56 -84Z" fill={hair} />
          <path d="M-42 -130C-32 -150 -8 -158 14 -156M52 -136C58 -126 60 -112 58 -100" stroke="#4a5178" strokeWidth="5" fill="none" strokeLinecap="round" />
        </>
      }
      front={
        <>
          {/* a takeaway cup in a raised hand */}
          <path d="M-116 92C-146 124 -150 172 -128 194C-112 204 -92 192 -84 176L-70 136L-96 122Z" fill="#dd5b45" />
          <path d="M-100 124L-70 138L-66 118L-92 104Z" fill="#fff8ec" />
          <path d="M-92 112C-96 92 -90 74 -76 70L-50 76C-46 92 -52 110 -66 122Z" fill={ANNA.base} />
          <g transform="rotate(-5 -66 64)">
            <path d="M-92 30H-38L-44 104C-45 110 -50 112 -56 112H-74C-80 112 -85 110 -86 104Z" fill="#f7efe2" />
            <path d="M-90 54H-40L-43 86H-87Z" fill="#1f2c63" />
            <circle cx="-65" cy="70" r="9" fill="#ffcf4d" />
            <path d="M-98 20H-32V32H-98ZM-90 8H-40L-36 20H-94Z" fill="#3a2420" />
          </g>
          <path d="M-96 82C-98 76 -92 72 -86 74L-68 80M-96 94C-100 88 -94 84 -88 86L-70 92M-92 106C-96 100 -90 96 -84 98L-70 103" stroke={ANNA.base} strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M-92 87.500L-72 90M-91 99.500L-72 101" stroke={ANNA.dark} strokeWidth="2.400" strokeLinecap="round" opacity=".7" />
        </>
      }
    />
  );
}

/* ---------- Sam, who brings the parcels ---------- */

const SAM: Skin = { base: '#d39a69', dark: '#a86d3f', blush: '#de7652' };
function Sam({ mood }: { mood: Mood }) {
  return (
    <Figure
      mood={mood}
      back={<path d="M-50 -92C-54 -130 -30 -150 6 -150C44 -150 62 -126 60 -88L54 -62L44 -70Z" fill="#2a1f24" />}
      body={
        <>
          <path d={SHOULDERS} fill="#2f8f63" />
          <path d="M-128 210C-130 104 -112 52 -66 30L-50 210Z" fill="#14533a" opacity=".5" />
          <Neck skin={SAM} />
          <path d="M-46 20C-40 -2 -32 -10 -26 -14C-16 14 24 16 34 -16C42 -10 50 0 54 20C34 46 -24 48 -46 20Z" fill="#1f6e4b" />
          <path d="M6 34V210" stroke="#f5f8ef" strokeWidth="5" />
          <path d="M-118 96C-90 88 -40 92 4 100V120C-40 112 -92 108 -124 116ZM8 100C52 92 98 88 124 96L128 116C98 108 52 112 8 120Z" fill="#eef35c" />
          <path d="M-121 106C-92 98 -40 102 4 110M8 110C52 102 98 98 126 106" stroke="#fff" strokeWidth="5" fill="none" />
        </>
      }
      head={
        <>
          <Ear skin={SAM} />
          <path d={HEAD} fill={SAM.base} />
          <path d="M-46 -74C-44 -48 -26 -32 -2 -34C28 -36 48 -62 52 -88C40 -66 22 -62 4 -66C-8 -70 -18 -70 -26 -66C-36 -66 -42 -70 -46 -74Z" fill="#2a1f24" opacity=".2" />
          <Face skin={SAM} mood={mood} />
          <path d="M-46 -108C-50 -116 -46 -124 -40 -126L48 -128C54 -118 55 -106 53 -94C46 -106 40 -112 30 -114L-30 -112Z" fill="#2a1f24" />
          {/* helmet and its strap */}
          <path d="M52 -106C52 -74 36 -40 2 -30" stroke="#1f2c63" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M-62 -118C-66 -168 -34 -198 8 -198C56 -198 80 -164 76 -112C60 -128 -20 -134 -62 -118Z" fill="#ffc53d" />
          <path d="M-62 -118C-66 -168 -34 -198 8 -198C-18 -184 -30 -160 -30 -126C-42 -124 -52 -122 -62 -118Z" fill="#d9941a" opacity=".65" />
          <path d="M4 -194C10 -174 12 -150 11 -130M36 -188C46 -170 50 -150 49 -126" stroke="#1f2c63" strokeWidth="8" strokeLinecap="round" />
          <path d="M-70 -116C-34 -136 46 -136 82 -110L80 -100C44 -122 -30 -122 -72 -104Z" fill="#1f2c63" />
        </>
      }
      front={
        <>
          {/* a parcel */}
          <path d="M-88 112L10 104L104 112V210H-88Z" fill="#cf9458" />
          <path d="M-88 112L10 104L104 112L10 122Z" fill="#e9b67c" />
          <path d="M-88 112L10 122V210H-88Z" fill="#b87c44" />
          <path d="M-46 115.500L-8 120V210H-46ZM-46 115.500L50 107.500L84 110.500L-8 120Z" fill="#f4e2c0" opacity=".85" />
          <rect x="40" y="146" width="46" height="34" rx="3" fill="#fffdf6" />
          <path d="M47 156h30M47 164h20M47 172h26" stroke="#8a93aa" strokeWidth="3.600" strokeLinecap="round" />
          <path d="M-128 118C-142 146 -136 182 -112 190C-98 192 -88 180 -84 164L-88 132Z" fill="#2f8f63" />
          <path d="M132 118C146 146 142 182 124 190C110 194 104 184 102 168V134Z" fill="#2f8f63" />
          <path d="M-98 136C-84 130 -62 134 -58 146C-56 158 -66 168 -84 168C-94 166 -100 158 -98 136ZM112 138C104 132 92 134 90 146C90 158 98 168 108 168Z" fill={SAM.base} />
        </>
      }
    />
  );
}

export const PEOPLE: Record<SpeakerId, (p: { mood: Mood }) => ReactNode> = { mia: Mia, ben: Ben, rose: Rose, leo: Leo, anna: Anna, sam: Sam };
