import { NavLink, useLocation } from 'react-router-dom';
import { siteOf } from '@/lib/ui/site';
import { cn } from '@/lib/utils';

/** English (IELTS) ↔ Chinese (HSK) ↔ Korean (Hangul) ↔ German (A1) sites. Each keeps its own menu, data and pages. */
export function SiteSwitch({ vertical = false }: { vertical?: boolean }) {
  const site = siteOf(useLocation().pathname);
  const item = (on: boolean) =>
    cn(
      'flex items-center justify-center whitespace-nowrap rounded-md text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      vertical ? 'h-7 w-12' : 'h-7 px-2',
      on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
    );
  return (
    <nav aria-label="Chọn trang học" className={cn('flex gap-0.5 rounded-lg bg-muted p-0.5', vertical && 'flex-col')} data-testid="site-switch">
      <NavLink to="/dashboard" className={item(site === 'en')} aria-current={site === 'en' ? 'page' : undefined} title="Tiếng Anh · IELTS">
        EN
      </NavLink>
      <NavLink to="/zh" className={item(site === 'zh')} aria-current={site === 'zh' ? 'page' : undefined} title="Tiếng Trung · HSK" lang="zh">
        中文
      </NavLink>
      <NavLink to="/ko" className={item(site === 'ko')} aria-current={site === 'ko' ? 'page' : undefined} title="Tiếng Hàn · Hangul" lang="ko">
        한국어
      </NavLink>
      <NavLink to="/de" className={item(site === 'de')} aria-current={site === 'de' ? 'page' : undefined} title="Tiếng Đức · A1" lang="de">
        DE
      </NavLink>
    </nav>
  );
}
