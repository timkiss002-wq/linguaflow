import { Link } from 'react-router-dom';
import { SITE_GLYPH, useSite } from '@/lib/ui/site';
import { cn } from '@/lib/utils';

export interface Tile {
  to: string;
  label: string;
  note: string;
  /** the big mark of the tile: a letter, a character or a block of Hangul */
  glyph: string;
  /** colour the glyph with the site's second colour (the red pen, the persimmon) */
  warm?: boolean;
}

const TILES: Tile[] = [
  { to: '/grammar', label: 'Ngữ pháp', note: 'Bài học và dịch câu', glyph: 'S+V' },
  { to: '/vocabulary', label: 'Từ vựng', note: 'Sổ từ của bạn', glyph: 'Aa' },
  { to: '/review', label: 'Ôn tập', note: 'Thẻ đến hạn', glyph: '✓', warm: true },
  { to: '/ielts/reading', label: 'Reading', note: 'Đề IELTS', glyph: 'T/F' },
  { to: '/cau-ngu-phap', label: 'Writing & Speaking', note: 'Câu đục lỗ', glyph: '¶' },
];

/**
 * Shortcuts above the plan of the day. The picture of each is a typeset mark taken from the language itself — S+V and a red tick on the
 * English site, a character in a 田字格 box on the Chinese one, a Hangul block on the Korean one — not an icon on a gradient.
 */
export function FeatureTiles({ tiles = TILES }: { tiles?: Tile[] }) {
  const site = useSite();
  const font = SITE_GLYPH[site].font;
  return (
    <ul className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3', tiles.length > 3 && 'lg:grid-cols-5')} aria-label="Học theo kỹ năng">
      {tiles.map((t) => (
        <li key={t.to}>
          <Link
            to={t.to}
            className={cn(
              'group flex min-h-28 justify-between gap-2 overflow-hidden rounded-xl border bg-card p-3 shadow-soft transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              // five narrow tiles: the mark on top, so no label has to wrap beside it
              site === 'en' ? 'h-full flex-col-reverse p-4' : 'items-stretch',
            )}
          >
            <span className="flex min-w-0 flex-col justify-between">
              <span className="font-semibold leading-tight">{t.label}</span>
              <span className="text-xs text-muted-foreground">{t.note}</span>
            </span>
            <span
              aria-hidden
              className={cn(
                'flex shrink-0 items-center justify-center font-bold leading-none',
                site === 'en' ? 'self-start' : 'self-center',
                font,
                site === 'zh' ? 'tianzi size-12 border border-primary/40 text-2xl' : site === 'ko' ? 'size-12 rounded-xl bg-accent text-2xl' : 'h-8 text-2xl tracking-tight',
                t.warm ? 'text-warm' : 'text-primary',
              )}
            >
              {t.glyph}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
