import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { StudyLanguageProvider } from '@/features/study/StudyLanguageProvider';
import type { StudyLanguage } from '@/features/study/context';
import type { InsightData } from '@/lib/personal/insights';
import { useInsightData } from './api';

const w = (term: string, language: 'en' | 'zh', lapses: number) => ({ id: term, term, language, lapses, meaning_vi: null });
const chinese = Array.from({ length: 12 }, (_, i) => w(`字${i}`, 'zh', 9));
const REPORT = {
  days: 60,
  // the database lists the ten most forgotten words of both languages: here all Chinese
  leeches: chinese.slice(0, 10),
  reviews: [
    { language: 'en', rating: 'good', count: 30 },
    { language: 'zh', rating: 'again', count: 80 },
  ],
} as unknown as InsightData;

vi.mock('@/features/auth/useAuth', () => ({ useUser: () => ({ id: 'u1' }) }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => ({ rpc: async () => ({ data: REPORT, error: null }) }) }));
vi.mock('@/features/vocabulary/api', () => ({ useVocabulary: () => ({ data: [...chinese, w('scarce', 'en', 2), w('novel', 'en', 3), w('vivid', 'en', 1)] }) }));

const read = async (lang: StudyLanguage) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>
      <StudyLanguageProvider lang={lang}>{children}</StudyLanguageProvider>
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useInsightData(60), { wrapper });
  await waitFor(() => expect(result.current.data).toBeDefined());
  return result.current.data!;
};

it('reports on the language being studied only, however many Chinese words the notebook holds', async () => {
  const en = await read('en');
  expect(en.leeches.map((l) => l.term)).toEqual(['novel', 'scarce']);
  expect(en.reviews).toEqual([{ language: 'en', rating: 'good', count: 30 }]);
  const zh = await read('zh');
  expect(zh.leeches).toHaveLength(10);
  expect(zh.leeches.every((l) => l.language === 'zh')).toBe(true);
});
