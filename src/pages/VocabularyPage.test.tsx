import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { VocabWord } from '@/features/vocabulary/api';
import VocabularyPage from './VocabularyPage';

const WORDS = Array.from({ length: 250 }, (_, i) => ({
  id: `w${i}`,
  term: `word${i}`,
  meaning_vi: `nghĩa ${i}`,
  language: 'en',
  topic: 'Economics',
  part_of_speech: 'noun',
  examples: [],
  status: 'new',
  created_at: new Date(2026, 0, 1, 0, 0, 250 - i).toISOString(),
})) as unknown as VocabWord[];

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
});
