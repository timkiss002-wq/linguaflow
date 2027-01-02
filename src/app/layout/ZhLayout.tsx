import { AudioLines, BookA, BookOpen, ClipboardCheck, GraduationCap, Languages, type LucideIcon, MessageCircle, MessagesSquare, Route, ScrollText, Sun, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCsca } from '@/features/csca/store';
import { useDueToday } from '@/features/dashboard/api';
import { useDeProgress } from '@/features/de/store';
import { useMoveOldProgress } from '@/features/hsk/api';
import { TypingSoundButton } from '@/features/profile/TypingSoundButton';
import { StudyLanguageProvider } from '@/features/study/StudyLanguageProvider';
import { dueCsca } from '@/lib/csca/progress';
import { dueCards } from '@/lib/de/progress';
import { useSiteTheme } from '@/lib/ui/site';
import { BottomTabs } from './BottomNav';
import type { SectionTab } from './nav';
import { RailFrame } from './Rail';
import { TabBar } from './SectionTabs';
import { SiteSwitch } from './SiteSwitch';
import { TodayChip } from './TodayMini';
import { UserMenu } from './UserMenu';

/**
 * The Chinese (/zh), Korean (/ko) and German (/de) sites, with the same EN / 中文 / 한국어 / DE switch as the English site. Chinese looks like the
 * English site and shares its vocabulary pages (Từ vựng: Sổ từ | Ôn tập | Đục lỗ). Korean: Hôm nay (Hangul lessons + review) and Bảng chữ.
 * Practising is a focus page with only a way out.
 */
interface SiteConfig {
  /** '/zh' */
  home: string;
  /** shown in the top bar: 中文 / 한국어 */
  badge: string;
  lang: string;
  name: string;
  items: { to: string; label: string; /** on the phone's bottom bar */ short?: string; hint: string; icon: LucideIcon; end: boolean; /** its pages, as tabs above the content */ tabs?: SectionTab[] }[];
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
    { to: '/zh/lo-trinh', label: 'Lộ trình', hint: 'HSK3 → HSK6 theo chủ đề, 4 phần × 15 phút mỗi ngày', icon: Route, end: false },
    {
      to: '/zh/tu-vung',
      label: 'Từ vựng',
      hint: 'Sổ từ, ôn tập, đục lỗ',
      icon: BookA,
      end: false,
      tabs: [
        { to: '/zh/tu-vung', label: 'Sổ từ' },
        { to: '/zh/on-tap', label: 'Ôn tập' },
        { to: '/zh/duc-lo', label: 'Đục lỗ' },
      ],
    },
    { to: '/zh/ngu-phap', label: 'Ngữ pháp', hint: 'Ngữ pháp và sắp xếp câu', icon: Languages, end: false },
    { to: '/zh/hoi-thoai', label: 'Hội thoại', hint: 'Trò chuyện theo tình huống, có giọng đọc', icon: MessageCircle, end: false },
    { to: '/zh/hskk', label: 'HSKK', hint: 'Ôn luyện nói HSKK: 1 phút gợi ý + 7 phút gõ bài', icon: MessagesSquare, end: false },
    {
      to: '/zh/csca/tieng-trung',
      label: 'Luyện thi CSCA',
      short: 'CSCA',
      hint: 'Tiếng Trung xã hội và Toán của kỳ thi CSCA, từ vựng riêng',
      icon: ScrollText,
      end: false,
      tabs: [
        { to: '/zh/csca/tieng-trung', label: 'Tiếng Trung xã hội' },
        { to: '/zh/csca/toan', label: 'Toán' },
        { to: '/zh/csca/tu-vung', label: 'Sổ từ CSCA' },
        { to: '/zh/csca/on-tu', label: 'Ôn từ CSCA' },
      ],
    },
  ],
  focus: [
    { prefix: '/zh/hskk/lam/', exit: '/zh/hskk' },
    { prefix: '/zh/tu-vung/luyen', exit: '/zh/tu-vung' },
    { prefix: '/zh/csca/tieng-trung/', exit: '/zh/csca/tieng-trung' },
    { prefix: '/zh/csca/toan/', exit: '/zh/csca/toan' },
  ],
};

const KO: SiteConfig = {
  home: '/ko',
  badge: '한국어',
  lang: 'ko',
  name: 'Tiếng Hàn',
  items: [
    { to: '/ko', label: 'Hôm nay', hint: 'Bài học Hangul và ôn tập', icon: Sun, end: true },
    { to: '/ko/so-cap', label: 'TOPIK I', hint: '60 buổi: từ vựng, ngữ pháp, hội thoại', icon: GraduationCap, end: false },
    { to: '/ko/tu-vung', label: 'Sổ từ', hint: 'Các từ đã học, câu ví dụ và lịch ôn', icon: BookOpen, end: false },
    { to: '/ko/ngu-phap', label: 'Ngữ pháp', hint: '120 mẫu câu TOPIK I', icon: Languages, end: false },
    { to: '/ko/hoi-thoai', label: 'Hội thoại', hint: '60 tình huống, tự chọn câu trả lời', icon: MessagesSquare, end: false },
    { to: '/ko/de-thi', label: 'Luyện đề', short: 'Đề', hint: '6 đề nghe và đọc theo dạng TOPIK I', icon: ClipboardCheck, end: false },
    { to: '/ko/bang-chu-cai', label: 'Bảng chữ', short: 'Chữ', hint: 'Bảng chữ cái Hangul, cách đọc, ghép khối', icon: BookA, end: false },
  ],
  focus: [
    { prefix: '/ko/hoc', exit: '/ko' },
    { prefix: '/ko/so-cap/', exit: '/ko/so-cap' },
    { prefix: '/ko/de-thi/', exit: '/ko/de-thi' },
  ],
};

const DE: SiteConfig = {
  home: '/de',
  badge: 'Deutsch',
  lang: 'de',
  name: 'Tiếng Đức',
  items: [
    { to: '/de', label: 'Hôm nay', hint: 'Ôn từ đến hạn và bài học tiếp theo', icon: Sun, end: true },
    { to: '/de/phat-am', label: 'Phát âm', hint: 'Bảng chữ cái, ä ö ü ß và cách đọc cho người Việt', icon: AudioLines, end: false },
    {
      to: '/de/tu-vung',
      label: 'Từ vựng',
      hint: 'Sổ từ và ôn tập',
      icon: BookA,
      end: false,
      tabs: [
        { to: '/de/tu-vung', label: 'Sổ từ' },
        { to: '/de/on-tap', label: 'Ôn tập' },
      ],
    },
    { to: '/de/ngu-phap', label: 'Ngữ pháp', hint: 'Các điểm ngữ pháp A1 đã học', icon: Languages, end: false },
    { to: '/de/hoi-thoai', label: 'Hội thoại', hint: 'Nói chuyện trong các tình huống', icon: MessagesSquare, end: false },
  ],
  focus: [
    { prefix: '/de/bai/', exit: '/de' },
    { prefix: '/de/phat-am/', exit: '/de/phat-am' },
  ],
};

export const ZhLayout = () => (
  <StudyLanguageProvider lang="zh">
    <ZhSite />
  </StudyLanguageProvider>
);
export const KoLayout = () => (
  <SiteLayout site={KO}>
    <Outlet />
  </SiteLayout>
);

export const DeLayout = () => <DeSite />;
function DeSite() {
  return (
    <SiteLayout site={DE} due={{ '/de/tu-vung': dueCards(useDeProgress()).length }}>
      <Outlet />
    </SiteLayout>
  );
}

function ZhSite() {
  return (
    <SiteLayout site={ZH} due={{ '/zh/tu-vung': useDueToday(), '/zh/csca/tieng-trung': dueCsca(useCsca()).length }}>
      <OldProgress>
        <Outlet />
      </OldProgress>
    </SiteLayout>
  );
}

/** The first visit after the notebook replaced the old word list waits until its progress has been moved over. */
function OldProgress({ children }: { children: ReactNode }) {
  const move = useMoveOldProgress();
  if (move.ready) return children;
  if (move.error) return <ErrorState error={move.error} onRetry={move.retry} />;
  return (
    <div role="status">
      <p className="mb-3 text-sm text-muted-foreground">Đang đưa các từ đã học vào Sổ từ…</p>
      <Skeleton className="h-96" />
    </div>
  );
}

function SiteLayout({ site, due, children }: { site: SiteConfig; /** cards to review today, shown on the menu: by the item's path */ due?: Record<string, number | undefined>; children: ReactNode }) {
  useSiteTheme();
  const ITEMS = site.items;
  const { pathname } = useLocation();
  const focus = site.focus.find((f) => pathname.startsWith(f.prefix));
  if (focus) {
    return (
      <div className="min-h-screen bg-background" data-site={site.lang}>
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
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    );
  }
  const at = (to: string) => pathname === to || pathname.startsWith(`${to}/`);
  const items = ITEMS.map((i) => ({
    ...i,
    on: i.end ? pathname === i.to : [i.to, ...(i.tabs ?? []).map((t) => t.to)].some(at),
    ...(due?.[i.to] ? { badge: due[i.to], badgeTitle: `${due[i.to]} thẻ cần ôn hôm nay` } : {}),
  }));
  const item = items.find((i) => i.on);
  const title = item?.label ?? site.name;
  return (
    <div className="min-h-screen" data-site={site.lang}>
      <RailFrame home={site.home} items={items} label={`Menu ${site.name}`} testId={`${site.lang}-rail`} />
      <header className="flex h-14 items-center gap-3 border-b bg-card px-4 sm:px-6 lg:hidden">
        <Logo to={site.home} className="max-[389px]:[&>span:last-child]:hidden" />
        <div className="ml-auto">
          <SiteSwitch />
        </div>
        <div className="w-10">
          <UserMenu compact />
        </div>
      </header>
      <div className="lg:pl-60">
        {site !== KO ? (
          <TabBar label={title} tabs={item?.tabs ?? []} current={item?.tabs?.find((t) => at(t.to))} />
        ) : (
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
        )}
        <main className="min-w-0 pb-24 lg:pb-0">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
      <BottomTabs label={`Menu ${site.name}`} items={items.map((i) => ({ ...i, label: i.short ?? i.label }))} />
    </div>
  );
}
