import { BookA, BookOpen, BookOpenCheck, Cpu, Home, Languages, Layers, LineChart, Map, MessagesSquare, PenLine, Timer, type LucideIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { useDueToday } from '@/features/dashboard/api';
import { cn } from '@/lib/utils';
import { SiteSwitch } from './SiteSwitch';
import { UserMenu } from './UserMenu';

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  tile: string;
  also?: string[];
}

const ITEMS: Item[] = [
  { to: '/dashboard', label: 'Trang chủ', icon: Home, tile: 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-200' },
  { to: '/thi-19-12', label: 'Thi Writing 19/12', icon: Timer, tile: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-200' },
  { to: '/lo-trinh', label: 'Lộ trình học tập', icon: Map, tile: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200', also: ['/chang'] },
  { to: '/grammar', label: 'Ngữ pháp', icon: Languages, tile: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200' },
  { to: '/vocabulary', label: 'Từ vựng', icon: BookA, tile: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200', also: ['/word-forms', '/writing-notebook'] },
  { to: '/review', label: 'Ôn tập', icon: Layers, tile: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200' },
  { to: '/ielts/reading', label: 'Reading', icon: BookOpen, tile: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200', also: ['/ielts'] },
  { to: '/cau-ngu-phap', label: 'Writing & Speaking', icon: PenLine, tile: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200', also: ['/cau-duc-lo', '/writing'] },
  { to: '/truyen', label: 'Truyện tranh', icon: MessagesSquare, tile: 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200' },
  { to: '/bai-tap', label: 'Bài tập tổng hợp', icon: BookOpenCheck, tile: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' },
  { to: '/tieng-anh-cntt', label: 'Tiếng Anh CNTT', icon: Cpu, tile: 'bg-lime-100 text-lime-700 dark:bg-lime-500/20 dark:text-lime-200' },
  { to: '/statistics', label: 'Tiến độ', icon: LineChart, tile: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-200', also: ['/insights'] },
];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export interface RailItem {
  to: string;
  label: string;
  icon: LucideIcon;
  tile: string;
  on: boolean;
  hint?: string;
  badge?: number;
  badgeTitle?: string;
}

/** The desktop sidebar shared by the three sites: logo, site switch, one labelled row per place with its own colour, the account at the bottom. */
export function RailFrame({ home, items, label, testId }: { home: string; items: RailItem[]; label: string; testId: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-card px-3 py-4 lg:flex" data-testid={testId}>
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

/** Desktop main menu of the English site. */
export function Rail() {
  const { pathname } = useLocation();
  const due = useDueToday();
  const items = ITEMS.map((s) => ({
    ...s,
    on: [s.to, ...(s.also ?? [])].some((p) => under(pathname, p)),
    ...(s.to === '/review' && due ? { badge: due, badgeTitle: `${due} thẻ cần ôn hôm nay` } : {}),
  }));
  return <RailFrame home="/dashboard" items={items} label="Menu chính" testId="rail" />;
}
