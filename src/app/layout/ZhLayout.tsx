import { BookA, GraduationCap, Languages, type LucideIcon, MessagesSquare, Route, Sun, X } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { TypingSoundButton } from '@/features/profile/TypingSoundButton';
import { useSiteTheme } from '@/lib/ui/site';
import { BottomTabs } from './BottomNav';
import { RailFrame } from './Rail';
import { SiteSwitch } from './SiteSwitch';
import { TodayChip } from './TodayMini';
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
  items: { to: string; label: string; hint: string; icon: LucideIcon; tile: string; end: boolean }[];
  /** focus pages (no menu) and where their exit goes */
  focus: { prefix: string; exit: string }[];
}

const ZH: SiteConfig = {
  home: '/zh',
  badge: '中文',
  lang: 'zh',
  name: 'Tiếng Trung',
  items: [
    { to: '/zh', label: 'Hôm nay', hint: 'Ôn từ đến hạn và học từ mới', icon: Sun, tile: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200', end: true },
    { to: '/zh/lo-trinh', label: 'Lộ trình', hint: 'HSK4 trong 25 ngày, 4 phần × 15 phút', icon: Route, tile: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200', end: false },
    { to: '/zh/tu-vung', label: 'Từ vựng', hint: 'Danh sách HSK4 – HSK6', icon: BookA, tile: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200', end: false },
    { to: '/zh/ngu-phap', label: 'Ngữ pháp', hint: 'Ngữ pháp HSK4 và sắp xếp câu', icon: Languages, tile: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200', end: false },
    { to: '/zh/hskk', label: 'HSKK', hint: 'Ôn luyện nói HSKK: 1 phút gợi ý + 7 phút gõ bài', icon: MessagesSquare, tile: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200', end: false },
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
    { to: '/ko', label: 'Hôm nay', hint: 'Bài học Hangul và ôn tập', icon: Sun, tile: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200', end: true },
    { to: '/ko/so-cap', label: 'TOPIK I', hint: '60 buổi: từ vựng, ngữ pháp, hội thoại', icon: GraduationCap, tile: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200', end: false },
    { to: '/ko/bang-chu-cai', label: 'Bảng chữ', hint: 'Bảng chữ cái Hangul, cách đọc, ghép khối', icon: BookA, tile: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200', end: false },
  ],
  focus: [
    { prefix: '/ko/hoc', exit: '/ko' },
    { prefix: '/ko/so-cap/', exit: '/ko/so-cap' },
  ],
};

export const ZhLayout = () => <SiteLayout site={ZH} />;
export const KoLayout = () => <SiteLayout site={KO} />;

function SiteLayout({ site }: { site: SiteConfig }) {
  useSiteTheme();
  const ITEMS = site.items;
  const { pathname } = useLocation();
  const focus = site.focus.find((f) => pathname.startsWith(f.prefix));
  if (focus) {
    return (
      <div className="min-h-screen" data-site={site.lang}>
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <Logo to={site.home} />
          <div className="flex items-center gap-1">
            <TypingSoundButton />
            <Button asChild variant="ghost" size="sm">
              <Link to={focus.exit} aria-label="Thoát chế độ tập trung">
                <X /> Thoát
              </Link>
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    );
  }
  const items = ITEMS.map((i) => ({ ...i, on: i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(`${i.to}/`) }));
  const title = items.find((i) => i.on)?.label ?? site.name;
  return (
    <div className="min-h-screen" data-site={site.lang}>
      <RailFrame home={site.home} items={items} label={`Menu ${site.name}`} testId={`${site.lang}-rail`} />
      <header className="flex h-14 items-center gap-3 border-b bg-card px-4 sm:px-6 lg:hidden">
        <Logo to={site.home} />
        <div className="ml-auto">
          <SiteSwitch />
        </div>
        <div className="w-10">
          <UserMenu compact />
        </div>
      </header>
      <div className="lg:pl-60">
        <div className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
          <div className="flex h-12 items-center px-4 sm:px-6 lg:px-8">
            <p className="flex-1 text-sm font-semibold">
              <span lang={site.lang}>{site.badge}</span> · {title}
            </p>
            <div className="flex shrink-0 items-center gap-3">
              <TypingSoundButton />
              <TodayChip />
            </div>
          </div>
        </div>
        <main className="min-w-0 pb-24 lg:pb-0">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
      <BottomTabs label={`Menu ${site.name}`} items={items} />
    </div>
  );
}
