import { type LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { sectionFor, SECTIONS } from './nav';

/** Phone navigation: a tab bar at the bottom, within thumb reach. */
export function BottomTabs({ items, label }: { items: { to: string; label: string; icon: LucideIcon; on: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className={cn('grid', items.length > 6 && 'text-center leading-tight [&_a]:text-[11px]')} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((s) => (
          <li key={s.to}>
            <NavLink to={s.to} aria-current={s.on ? 'page' : undefined} className="flex flex-col items-center gap-0.5 py-2 text-xs font-medium">
              <span className={cn('flex h-7 w-10 items-center justify-center rounded-full transition-colors', s.on ? 'bg-primary/10 text-primary' : 'text-muted-foreground')}>
                <s.icon className="size-5" aria-hidden />
              </span>
              <span className={s.on ? 'text-primary' : 'text-muted-foreground'}>{s.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The five areas of the English site. */
export function BottomNav() {
  const active = sectionFor(useLocation().pathname)?.id;
  return <BottomTabs label="Menu chính" items={SECTIONS.map((s) => ({ to: s.to, label: s.short ?? s.label, icon: s.icon, on: active === s.id }))} />;
}
