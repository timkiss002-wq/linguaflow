import { LOOKS, ME, Person, ScenePicture } from '@/features/scenes/ScenePicture';
import type { Speaker } from '@/features/scenes/useConversation';
import type { DePlace } from '@/lib/de/course';
import { cn } from '@/lib/utils';

/** Looks of the people the learner talks to (drawn for the English conversations) and how high their voice is. */
const PEOPLE: Record<string, { look: string; pitch: number }> = {
  Anna: { look: 'Linh', pitch: 1.15 },
  'Frau Berg': { look: 'Mai', pitch: 1.05 },
  Mutter: { look: 'Mai', pitch: 1.1 },
  Max: { look: 'Nam', pitch: 0.85 },
  Tom: { look: 'Nam', pitch: 1.35 },
  'Herr Berg': { look: 'David', pitch: 0.75 },
  Kellner: { look: 'David', pitch: 0.8 },
};
export const personOf = (who: string) => PEOPLE[who] ?? PEOPLE.Anna!;

const ROOM: Record<Exclude<DePlace, 'cafe' | 'supermarket' | 'park' | 'friends' | 'shop'>, { name: string; wall: string; floor: string; things: [string, number, number, number][] }> = {
  home: { name: 'nhà', wall: '#fbe9d2', floor: '#d9a877', things: [['🪟', 320, 175, 92], ['🖼️', 85, 175, 68], ['🪴', 560, 270, 92]] },
  class: { name: 'lớp học', wall: '#dbe9f6', floor: '#c9b18d', things: [['🗺️', 320, 175, 96], ['🕒', 85, 165, 56], ['📚', 560, 275, 80]] },
  clinic: { name: 'phòng khám', wall: '#dff3ee', floor: '#b9cfd0', things: [['🩺', 320, 180, 78], ['🧴', 85, 275, 66], ['🌡️', 560, 180, 64]] },
};

/** The place with the two people talking. Cafés, shops and streets are the drawings of the English site; rooms are simpler. */
export function TalkPicture({ place, who, speaker, className }: { place: DePlace; who: string; speaker: Speaker; className?: string }) {
  const { look } = personOf(who);
  if (place !== 'home' && place !== 'class' && place !== 'clinic')
    return <ScenePicture place={place === 'cafe' ? 'cafe' : place === 'supermarket' || place === 'shop' ? 'supermarket' : 'park'} who={who} look={look} speaker={speaker} className={className} />;
  const room = ROOM[place];
  return (
    <svg viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" className={cn('block w-full', className)} role="img" aria-label={`Bạn và ${who} ở ${room.name}`}>
      <rect width="640" height="420" fill={room.wall} />
      <rect y="300" width="640" height="120" fill={room.floor} />
      {room.things.map(([t, x, y, size]) => (
        <text key={t} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle">
          {t}
        </text>
      ))}
      <Person x={200} y={222} dir={1} look={LOOKS[look]!} talking={speaker === 'them'} />
      <Person x={440} y={222} dir={-1} look={ME} talking={speaker === 'me'} />
    </svg>
  );
}
