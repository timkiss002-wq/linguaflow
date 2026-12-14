import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildIndex, type Family } from '@/lib/wordforms';
import { readProgress } from '@/lib/wordforms/progress';
import { FamilyReview } from './FamilyReview';

vi.mock('./api', () => ({ useRecordWordForm: () => ({ mutate: vi.fn() }) }));

const FAMILY: Family = {
  id: 'celebrate',
  note: null,
  traps: [],
  members: [
    { word: 'celebrate', pos: 'verb', meaning_vi: 'ăn mừng' },
    { word: 'celebration', pos: 'noun', meaning_vi: null },
  ],
  examples: [{ id: 1, sentence: 'We held a [celebration].', answer: 'celebration', answer_pos: 'noun', base_word: 'celebrate', why: 'sau mạo từ' }],
};

describe('FamilyReview', () => {
  it('keeps a wrong answer until it is retyped right, then moves to the sentence and saves FALSE', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <FamilyReview families={[FAMILY]} index={buildIndex([FAMILY])} onExit={() => {}} />
      </QueryClientProvider>,
    );
    const next = () => screen.getByRole('button', { name: /Sang bước 2|Hoàn thành/ }) as HTMLButtonElement;
    const type = (label: string, value: string) => {
      const input = screen.getByLabelText(label);
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: 'Enter' });
    };
    type('celebrate noun', 'celebrat');
    expect(screen.getByText(/Đáp án: celebration/)).toBeTruthy();
    expect(next().disabled).toBe(true);
    type('celebrate noun', 'celebration');
    fireEvent.click(next());
    type('Câu 1', 'celebration');
    fireEvent.click(next());
    expect(readProgress().celebrate?.correct).toBe(false);
  });
});
