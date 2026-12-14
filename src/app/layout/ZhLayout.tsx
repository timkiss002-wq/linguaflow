import { BookA, GraduationCap, Languages, type LucideIcon, MessagesSquare, Sun, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo, LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SiteSwitch } from './SiteSwitch';
import { UserMenu } from './UserMenu';

/**
 * The Chinese (/zh) and Korean (/ko) sites. Chinese: its own menu — Hôm nay (review + new words), Từ vựng (the HSK4–6 list) and HSKK (speaking prompts, typed) — and the same
 * EN / 中文 / 한국어 switch as the English site. Korean: Hôm nay (Hangul lessons + review) and Bảng chữ. Practising (/zh/hoc) is a focus page with only a way out.
 */
interface SiteConfig {
  /** '/zh' */
  home: string;
  /** shown in the top bar: 中文 / 한국어 */
  badge: string;
  lang: string;
  name: string;
  items: { to: string; label: string; hint: string; icon: LucideIcon; end: boolean }[];
  /** focus pages (no menu) and where their exit goes */
  focus: { prefix: string; exit: string }[];
}

const ZH: SiteConfig = {
  home: '/zh',
  badge: '中文',
  lang: 'zh',
  name: 'Tiếng Trung',
  items: [
    { to: '/zh', label: 'Hôm nay', hint: 'Ôn từ đến hạn và học từ mới', icon: Sun, end: true },
    { to: '/zh/tu-vung', label: 'Từ vựng', hint: 'Danh sách HSK4 – HSK6', icon: BookA, end: false },
    { to: '/zh/ngu-phap', label: 'Ngữ pháp', hint: 'Ngữ pháp HSK4 và sắp xếp câu', icon: Languages, end: false },
    { to: '/zh/hskk', label: 'HSKK', hint: 'Ôn luyện nói HSKK: 1 phút gợi ý + 7 phút gõ bài', icon: MessagesSquare, end: false },
  ],
  focus: [
    { prefix: '/zh/hoc', exit: '/zh' },
    { prefix: '/zh/hskk/lam/', exit: '/zh/hskk' },
    { prefix: '/zh/tu-vung/luyen', exit: '/zh/tu-vung' },
  ],
};

const KO: SiteConfig = {
  home: '/ko',
  badge: '한국어',
  lang: 'ko',
  name: 'Tiếng Hàn',
  items: [
    { to: '/ko', label: 'Hôm nay', hint: 'Bài học Hangul và ôn tập', icon: Sun, end: true },
    { to: '/ko/so-cap', label: 'Sơ cấp 1', hint: '30 bài: từ vựng, ngữ pháp, hội thoại', icon: GraduationCap, end: false },
    { to: '/ko/bang-chu-cai', label: 'Bảng chữ', hint: 'Bảng chữ cái Hangul, cách đọc, ghép khối', icon: BookA, end: false },
  ],
  focus: [
    { prefix: '/ko/hoc', exit: '/ko' },
    { prefix: '/ko/so-cap/', exit: '/ko/so-cap' },
  ],
};

export const ZhLayout = () => <SiteLayout site={ZH} />;
export const KoLayout = () => <SiteLayout site={KO} />;

function SiteLayout({ site }: { site: SiteConfig }) {
  const ITEMS = site.items;
  const { pathname } = useLocation();
  const focus = site.focus.find((f) => pathname.startsWith(f.prefix));
  if (focus) {
    return (
      <div className="min-h-screen" data-site={site.lang}>
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <Logo to={site.home} />
          <Button asChild variant="ghost" size="sm">
            <Link to={focus.exit} aria-label="Thoát chế độ tập trung">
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
  const title = ITEMS.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)))?.label ?? site.name;
  return (
    <div className="min-h-screen bg-background" data-site={site.lang}>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col items-center border-r bg-card py-3 lg:flex" data-testid={`${site.lang}-rail`}>
        <NavLink to={site.home} aria-label={`LinguaFlow ${site.badge} — Hôm nay`} className="mb-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <LogoMark className="size-9" />
        </NavLink>
        <div className="mb-4">
          <SiteSwitch vertical />
        </div>
        <nav aria-label={`Menu ${site.name}`} className="flex flex-1 flex-col items-center gap-1.5">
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
        <Logo to={site.home} />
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
              <span lang={site.lang}>{site.badge}</span> · {title}
            </p>
            <nav className="flex gap-1 lg:hidden" aria-label={`Menu ${site.name}`}>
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
