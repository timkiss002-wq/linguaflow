import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** The four sites of the app: English (IELTS), Chinese (HSK), Korean (Hangul) and German (A1). */
export type Site = 'en' | 'zh' | 'ko' | 'de';

export const siteOf = (pathname: string): Site => (['zh', 'ko', 'de'] as const).find((s) => pathname === `/${s}` || pathname.startsWith(`/${s}/`)) ?? 'en';

export const useSite = (): Site => siteOf(useLocation().pathname);

/** Puts the look of the site on <html> so its colours, fonts and paper apply everywhere, dialogs included. Chinese and German wear the English look. */
export function useSiteTheme(): Site {
  const site = useSite();
  useEffect(() => {
    document.documentElement.dataset.site = site === 'ko' ? 'ko' : 'en';
    return () => {
      delete document.documentElement.dataset.site;
    };
  }, [site]);
  return site;
}

/** The letter on the logo and the big character of each site. */
export const SITE_GLYPH: Record<Site, { logo: string; font: string }> = {
  en: { logo: 'A', font: 'font-display' },
  zh: { logo: '字', font: 'font-hanzi' },
  ko: { logo: '한', font: 'font-hangul' },
  de: { logo: 'ß', font: 'font-display' },
};
