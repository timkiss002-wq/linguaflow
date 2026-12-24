import { useMemo, type ReactNode } from 'react';
import { StudyLanguageContext, type StudyLanguage } from './context';

/** The language of the site around it: English (IELTS), or Chinese under /zh. The shared vocabulary pages read it. */
export function StudyLanguageProvider({ lang = 'en', children }: { lang?: StudyLanguage; children: ReactNode }) {
  const value = useMemo(() => ({ lang, setLang: () => {}, chosenToday: true }), [lang]);
  return <StudyLanguageContext.Provider value={value}>{children}</StudyLanguageContext.Provider>;
}
