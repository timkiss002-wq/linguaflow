import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

/** English (IELTS) site ↔ Chinese (HSK) site. Each keeps its own menu, data and pages. */
const isZhPath = (pathname: string) => pathname === '/zh' || pathname.startsWith('/zh/');

export function SiteSwitch({ vertical = false }: { vertical?: boolean }) {
  const zh = isZhPath(useLocation().pathname);
  const item = (on: boolean) =>
    cn(
      'flex items-center justify-center rounded-md text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      vertical ? 'h-7 w-12' : 'h-7 px-2.5',
      on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
    );
  return (
    <nav aria-label="Chọn trang học" className={cn('flex gap-0.5 rounded-lg bg-muted p-0.5', vertical && 'flex-col')} data-testid="site-switch">
      <NavLink to="/dashboard" className={item(!zh)} aria-current={!zh ? 'page' : undefined} title="Tiếng Anh · IELTS">
        EN
      </NavLink>
      <NavLink to="/zh" className={item(zh)} aria-current={zh ? 'page' : undefined} title="Tiếng Trung · HSK" lang="zh">
        中文
      </NavLink>
    </nav>
  );
}
