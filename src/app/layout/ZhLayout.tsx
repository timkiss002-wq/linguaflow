import { BookA, MessagesSquare, Sun, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo, LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SiteSwitch } from './SiteSwitch';
import { UserMenu } from './UserMenu';

/**
 * The Chinese site (/zh): its own menu — Hôm nay (review + new words), Từ vựng (the HSK4–6 list) and HSKK (speaking prompts, typed) — and the same
 * EN / 中文 switch as the English site. Practising (/zh/hoc) is a focus page with only a way out.
 */
const ITEMS = [
  { to: '/zh', label: 'Hôm nay', hint: 'Ôn từ đến hạn và học từ mới', icon: Sun, end: true },
  { to: '/zh/tu-vung', label: 'Từ vựng', hint: 'Danh sách HSK4 – HSK6', icon: BookA, end: false },
  { to: '/zh/hskk', label: 'HSKK', hint: 'Ôn luyện nói HSKK: 1 phút gợi ý + 7 phút gõ bài', icon: MessagesSquare, end: false },
];

export function ZhLayout() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/zh/hoc') || pathname.startsWith('/zh/hskk/lam/') || pathname.startsWith('/zh/tu-vung/luyen')) {
    return (
      <div className="min-h-screen" data-site="zh">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <Logo to="/zh" />
          <Button asChild variant="ghost" size="sm">
            <Link to={pathname.startsWith('/zh/hskk') ? '/zh/hskk' : pathname.startsWith('/zh/tu-vung') ? '/zh/tu-vung' : '/zh'} aria-label="Thoát chế độ tập trung">
              <X /> Thoát
            </Link>
          </Button>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    );
  }
  const title = ITEMS.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)))?.label ?? 'Tiếng Trung';
  return (
    <div className="min-h-screen bg-background" data-site="zh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col items-center border-r bg-card py-3 lg:flex" data-testid="zh-rail">
        <NavLink to="/zh" aria-label="LinguaFlow 中文 — Hôm nay" className="mb-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <LogoMark className="size-9" />
        </NavLink>
        <div className="mb-4">
          <SiteSwitch vertical />
        </div>
        <nav aria-label="Menu tiếng Trung" className="flex flex-1 flex-col items-center gap-1.5">
          {ITEMS.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              end={s.end}
              title={s.hint}
              className={({ isActive }) =>
                cn(
                  'flex w-16 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              <s.icon className="size-5" aria-hidden />
              <span className="leading-tight">{s.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="w-14">
          <UserMenu compact />
        </div>
      </aside>
      <header className="flex h-14 items-center gap-3 border-b bg-card px-4 sm:px-6 lg:hidden">
        <Logo to="/zh" />
        <div className="ml-auto">
          <SiteSwitch />
        </div>
        <div className="w-10">
          <UserMenu compact />
        </div>
      </header>
      <div className="lg:pl-20">
        <div className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
          <div className="flex h-12 items-center gap-4 px-4 sm:px-6 lg:px-8">
            <p className="flex-1 text-sm font-semibold">
              <span lang="zh">中文</span> · {title}
            </p>
            <nav className="flex gap-1 lg:hidden" aria-label="Menu tiếng Trung">
              {ITEMS.map((s) => (
                <NavLink key={s.to} to={s.to} end={s.end} className={({ isActive }) => cn('rounded-md px-2.5 py-1 text-sm', isActive ? 'bg-accent font-medium' : 'text-muted-foreground')}>
                  {s.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
        <main className="min-w-0">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
