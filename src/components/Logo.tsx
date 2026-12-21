import { Link } from 'react-router-dom';
import { SITE_GLYPH, useSite, type Site } from '@/lib/ui/site';
import { cn } from '@/lib/utils';

/** A square stamp with one letter of the language being studied: A, 字 or 한. */
export function LogoMark({ className, site = 'en' }: { className?: string; site?: Site }) {
  const g = SITE_GLYPH[site];
  return (
    <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-lg font-bold leading-none text-primary-foreground', g.font, site === 'zh' && '-rotate-3 rounded-sm', className)}>
      {g.logo}
    </span>
  );
}

export function Logo({ to = '/', className }: { to?: string; className?: string }) {
  const site = useSite();
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <LogoMark site={site} />
      <span className="font-display text-lg">LinguaFlow</span>
    </Link>
  );
}
