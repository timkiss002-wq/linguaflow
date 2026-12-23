import { X } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { useSiteTheme } from '@/lib/ui/site';
import { cn } from '@/lib/utils';
import { TypingSoundButton } from '@/features/profile/TypingSoundButton';
import { DailyGoalReminder } from '@/features/review/DailyGoalReminder';
import { StudyLanguageProvider } from '@/features/study/StudyLanguageProvider';
import { BottomNav } from './BottomNav';
import { isFocusRoute, sectionFor } from './nav';
import { Rail } from './Rail';
import { SiteSwitch } from './SiteSwitch';
import { TopBar } from './SectionTabs';
import { UserMenu } from './UserMenu';

/**
 * Desktop: a wide sidebar on the left, and a bar on top of the content with the area's pages
 * as tabs and today's streak. Phones: logo row, the same tab bar, areas in the bottom bar.
 */
export function AppLayout() {
  return (
    <StudyLanguageProvider>
      <Shell />
    </StudyLanguageProvider>
  );
}

function Shell() {
  useSiteTheme();
  const { pathname } = useLocation();
  const area = sectionFor(pathname)?.id;
  // Doing one task (dictation, a test, writing, typing practice): no menu, just a way out.
  if (isFocusRoute(pathname)) {
    const section = sectionFor(pathname);
    // back to the page this task was opened from (e.g. /grammar/passive → /grammar), else the area's first page
    const exit = section?.tabs?.filter((t) => pathname.startsWith(`${t.to}/`)).sort((a, b) => b.to.length - a.to.length)[0]?.to ?? section?.to ?? '/dashboard';
    return (
      <div className="min-h-screen bg-background" data-section={area}>
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <Logo to="/dashboard" />
          <div className="flex items-center gap-1">
            <TypingSoundButton />
            <Button asChild variant="ghost" size="sm">
              <Link to={exit} aria-label="Thoát chế độ tập trung">
                <X /> Thoát
              </Link>
            </Button>
          </div>
        </header>
        {/* The exam rooms (IELTS tests, Writing exam) cover this whole layout with their own full-screen frame. */}
        <main className={cn('mx-auto w-full px-4 py-6 sm:px-6 lg:py-8', pathname.startsWith('/ielts/') ? 'max-w-[1600px] lg:py-5' : 'max-w-5xl')}>
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Rail />
      {/* phones and tablets: logo and account on top, the areas in the bottom bar */}
      <header className="flex h-14 items-center gap-3 border-b bg-card px-4 sm:px-6 lg:hidden" data-testid="app-header">
        <Logo to="/dashboard" />
        <div className="ml-auto">
          <SiteSwitch />
        </div>
        <div className="w-10">
          <UserMenu compact />
        </div>
      </header>
      <div className="lg:pl-60">
        <TopBar />
        {/* Daily vocabulary goal: only on the home page (the Review page has its own card), not on every page. */}
        {pathname === '/dashboard' && <DailyGoalReminder />}
        <main className="min-w-0 pb-24 lg:pb-0" data-section={area}>
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
