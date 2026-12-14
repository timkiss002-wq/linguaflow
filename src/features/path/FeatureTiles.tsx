import { BookA, BookOpen, Languages, Layers, PenLine, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export interface Tile {
  to: string;
  label: string;
  note: string;
  icon: LucideIcon;
  bg: string;
}

const TILES: Tile[] = [
  { to: '/grammar', label: 'Ngữ pháp', note: 'Bài học và dịch câu', icon: Languages, bg: 'from-violet-500 to-violet-700' },
  { to: '/vocabulary', label: 'Từ vựng', note: 'Sổ từ của bạn', icon: BookA, bg: 'from-sky-500 to-sky-700' },
  { to: '/review', label: 'Ôn tập', note: 'Thẻ đến hạn', icon: Layers, bg: 'from-amber-600 to-orange-700' },
  { to: '/ielts/reading', label: 'Reading', note: 'Đề IELTS', icon: BookOpen, bg: 'from-emerald-600 to-emerald-800' },
  { to: '/cau-ngu-phap', label: 'Writing & Speaking', note: 'Câu đục lỗ', icon: PenLine, bg: 'from-rose-500 to-rose-700' },
];

/** Big picture-like shortcuts above the plan of the day; the pictures are drawn with shapes and our own icons. */
export function FeatureTiles({ tiles = TILES }: { tiles?: Tile[] }) {
  return (
    <ul className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3', tiles.length > 3 && 'lg:grid-cols-5')} aria-label="Học theo kỹ năng">
      {tiles.map((t) => (
        <li key={t.to}>
          <Link to={t.to} className={cn('relative block h-28 overflow-hidden rounded-2xl bg-gradient-to-br p-3 text-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', t.bg)}>
            <svg viewBox="0 0 120 100" className="absolute -bottom-3 -right-4 h-24 opacity-25" aria-hidden>
              <circle cx="70" cy="55" r="42" fill="white" />
              <circle cx="28" cy="20" r="12" fill="white" />
              <rect x="86" y="6" width="20" height="20" rx="5" fill="white" transform="rotate(18 96 16)" />
            </svg>
            <t.icon className="absolute bottom-3 right-3 size-10 drop-shadow" strokeWidth={1.6} aria-hidden />
            <span className="relative block font-bold leading-tight">{t.label}</span>
            <span className="relative mt-0.5 block text-xs text-white/90">{t.note}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
