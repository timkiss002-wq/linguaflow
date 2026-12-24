import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { StudyLanguageProvider } from '@/features/study/StudyLanguageProvider';
import type { VocabWord } from '@/features/vocabulary/api';
import VocabularyPage from './VocabularyPage';

const ENGLISH = Array.from({ length: 250 }, (_, i) => ({
  id: `w${i}`,
  term: `word${i}`,
  meaning_vi: `nghĩa ${i}`,
  language: 'en',
  topic: 'Economics',
  part_of_speech: 'noun',
  examples: [],
  status: 'new',
  created_at: new Date(2026, 0, 1, 0, 0, 250 - i).toISOString(),
}));
const CHINESE = [
  { id: 'z1', term: '爱情', reading: 'ài qíng', meaning_vi: 'tình yêu', topic: 'HSK4' },
  { id: 'z2', term: '安排', reading: 'ān pái', meaning_vi: 'sắp xếp', topic: 'HSK4' },
  { id: 'z3', term: '唉', reading: 'āi', meaning_vi: 'ôi', topic: 'HSK5' },
].map((w) => ({ ...w, language: 'zh', part_of_speech: 'noun', examples: [], status: 'learning', review_input: '', review_correct: false, typing_level: 0, created_at: '2026-12-01T00:00:00.000Z' }));
const WORDS = [...ENGLISH, ...CHINESE] as unknown as VocabWord[];

vi.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' }, session: null, loading: false }), useUser: () => ({ id: 'u1' }) }));
vi.mock('@/features/vocabulary/api', async (orig) => ({
  ...(await orig<typeof import('@/features/vocabulary/api')>()),
  useVocabulary: () => ({ data: WORDS, isPending: false, isError: false }),
}));

// the list switches between a table and cards by screen width
window.matchMedia ??= ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;

describe('VocabularyPage', () => {
  it('shows 100 words at a time, with a button to load 100 more until all are shown', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <VocabularyPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const shown = () => screen.getAllByText(/^word\d+$/).length;
    expect(screen.getByText('250 words')).toBeInTheDocument();
    expect(shown()).toBe(100);
    expect(screen.getByText('Đang hiện 100/250 từ')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tải thêm 100 từ/ }));
    expect(shown()).toBe(200);
    fireEvent.click(screen.getByRole('button', { name: /Tải thêm 50 từ/ }));
    expect(shown()).toBe(250);
    expect(screen.queryByRole('button', { name: /Tải thêm/ })).not.toBeInTheDocument();
  }, 20_000); // renders hundreds of rows: slow on CI runners

  it('is the same notebook on the Chinese site, with only the Chinese words and the HSK levels as topics', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <StudyLanguageProvider lang="zh">
            <VocabularyPage />
          </StudyLanguageProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Sổ từ tiếng Trung' })).toBeInTheDocument();
    expect(screen.getByText('3 words')).toBeInTheDocument();
    expect(screen.queryByText(/^word\d+$/)).not.toBeInTheDocument();
    for (const h of ['Từ mới', 'Loại từ', 'Phiên âm', 'Giải thích', 'Topic', 'Ví dụ', 'Ôn từ vựng', 'Check', 'Typing', 'Status', 'Ngày thêm']) expect(screen.getByRole('columnheader', { name: h })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Luyện gõ từ/ })).toHaveAttribute('href', expect.stringContaining('/zh/tu-vung/luyen'));
    fireEvent.change(screen.getByLabelText('Topic', { selector: 'select' }), { target: { value: 'HSK5' } });
    expect(screen.getByText('1 word')).toBeInTheDocument();
    expect(screen.getByText('唉')).toBeInTheDocument();
    expect(screen.queryByText('爱情')).not.toBeInTheDocument();
  });
});
