import { type LucideIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { useDueToday } from '@/features/dashboard/api';
import { cn } from '@/lib/utils';
import { sectionFor, SECTIONS } from './nav';
import { SiteSwitch } from './SiteSwitch';
import { UserMenu } from './UserMenu';

export interface RailItem {
  to: string;
  label: string;
  icon: LucideIcon;
  on: boolean;
  hint?: string;
  badge?: number;
  badgeTitle?: string;
}

/** The desktop sidebar shared by the three sites: logo, site switch, one labelled row per place, the account at the bottom. */
export function RailFrame({ home, items, label, testId }: { home: string; items: RailItem[]; label: string; testId: string }) {
  return (
    <aside className="rail fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-card px-3 py-4 text-foreground lg:flex" data-testid={testId}>
      <Logo to={home} className="mb-3 px-2" />
      <div className="mb-3 px-1">
        <SiteSwitch />
      </div>
      <nav aria-label={label} className="flex-1 space-y-0.5 overflow-y-auto">
        {items.map((s) => (
          <Link
            key={s.to}
            to={s.to}
            title={s.hint}
            aria-current={s.on ? 'page' : undefined}
            className={cn(
              'relative flex items-center gap-3 rounded-lg py-2 pl-4 pr-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              s.on ? 'bg-accent font-semibold text-accent-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-[hsl(var(--mark))]' : 'text-foreground/80 hover:bg-muted hover:text-foreground',
            )}
          >
            <s.icon className={cn('size-[18px] shrink-0', s.on ? 'text-primary' : 'text-muted-foreground')} strokeWidth={1.8} aria-hidden />
            <span className="flex-1">{s.label}</span>
            {!!s.badge && (
              <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs font-semibold text-primary-foreground tabular-nums" title={s.badgeTitle}>
                {s.badge}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="mt-2 rounded-xl border">
        <UserMenu />
      </div>
    </aside>
  );
}

/** Desktop main menu of the English site: the same five areas as the phone's bottom bar; their pages are tabs above the content. */
export function Rail() {
  const active = sectionFor(useLocation().pathname)?.id;
  const due = useDueToday();
  const items = SECTIONS.map((s) => ({
    to: s.to,
    label: s.label,
    icon: s.icon,
    hint: s.hint,
    on: active === s.id,
    ...(s.id === 'words' && due ? { badge: due, badgeTitle: `${due} thẻ cần ôn hôm nay` } : {}),
  }));
  return <RailFrame home="/dashboard" items={items} label="Menu chính" testId="rail" />;
}
