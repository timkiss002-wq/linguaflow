import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { VocabWord } from './api';
import { TypingPractice } from './TypingPractice';

vi.mock('./api', () => ({ useRecordTyping: () => ({ mutate: vi.fn() }) }));
vi.mock('@/features/wordforms/api', () => ({ useWordFamilyIndex: () => undefined }));
vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), error: null }) }));
vi.mock('@/features/study/context', () => ({ useNotebookPaths: () => ({ words: '/' }) }));

const show = (over: Partial<VocabWord>) =>
  render(
    <MemoryRouter>
      <TypingPractice queue={[{ id: '1', examples: [], context_sentence: null, typing_level: 0, ...over } as VocabWord]} onRestart={() => {}} />
    </MemoryRouter>,
  );
const answer = (text: string) => {
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest('form')!);
};
const zh = { language: 'zh', term: '地址', reading: 'dìzhǐ', meaning_vi: 'địa chỉ' } as const;

describe('Copy step', () => {
  it('hides the Vietnamese meaning of a Chinese word, also after a right answer', () => {
    show(zh);
    expect(screen.queryByText(/địa chỉ/)).toBeNull();
    answer('地址');
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(screen.queryByText(/địa chỉ/)).toBeNull();
  });

  it('shows the meaning after a wrong answer and keeps it while retyping', () => {
    show(zh);
    answer('地方');
    expect(screen.getByText(/địa chỉ/)).toBeInTheDocument();
    answer('地址');
    expect(screen.getByText(/địa chỉ/)).toBeInTheDocument();
  });

  it('keeps the meaning on English words', () => {
    show({ language: 'en', term: 'address', reading: null, meaning_vi: 'địa chỉ' });
    expect(screen.getByText(/địa chỉ/)).toBeInTheDocument();
  });
});
