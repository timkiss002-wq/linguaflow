import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** The three sites of the app: English (IELTS), Chinese (HSK) and Korean (Hangul). */
export type Site = 'en' | 'zh' | 'ko';

export const siteOf = (pathname: string): Site => (pathname === '/zh' || pathname.startsWith('/zh/') ? 'zh' : pathname === '/ko' || pathname.startsWith('/ko/') ? 'ko' : 'en');

export const useSite = (): Site => siteOf(useLocation().pathname);

/** Puts the look of the site on <html> so its colours, fonts and paper apply everywhere, dialogs included. Chinese wears the English look. */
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
};
