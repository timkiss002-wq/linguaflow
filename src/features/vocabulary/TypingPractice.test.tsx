import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { VocabWord } from './api';
import { TypingPractice } from './TypingPractice';

const mutate = vi.hoisted(() => vi.fn());
vi.mock('./api', () => ({ useRecordTyping: () => ({ mutate }) }));
vi.mock('@/features/hsk/api', () => ({ useHskBook: () => ({ data: undefined }) }));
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

describe('In context, Chinese', () => {
  const c = { zh: '姐姐在复习，你去外面玩儿吧，别[打扰]她。', py: 'jiě jie zài fù xí', vi: 'Chị đang ôn bài, đừng làm phiền chị.', ask: '说话的人让他出去，是因为：', right: '姐姐要学习', wrong: ['姐姐生病了', '外面很好玩儿'], why: 'Chị cần tập trung.' };
  const open = () => {
    mutate.mockClear();
    render(
      <MemoryRouter>
        <TypingPractice queue={[{ ...zh, id: '1', term: '打扰', meaning_vi: 'làm phiền', examples: [], context_sentence: null, typing_level: 4 } as unknown as VocabWord]} choices={new Map([['打扰', c]])} onRestart={() => {}} />
      </MemoryRouter>,
    );
  };

  it('asks a question with three answers and translates nothing before the answer', () => {
    open();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText(c.ask)).toBeInTheDocument();
    for (const o of [c.right, ...c.wrong]) expect(screen.getByRole('button', { name: new RegExp(o) })).toBeInTheDocument();
    expect(screen.queryByText(/làm phiền/)).toBeNull();
    expect(screen.queryByText(c.why)).toBeNull();
  });

  it('saves a wrong answer once, then shows the right one, the reason and the translation', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /姐姐生病了/ }));
    fireEvent.click(screen.getByRole('button', { name: /姐姐要学习/ }));
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0]![0]).toEqual({ id: '1', mode: 'cloze', typed: '姐姐生病了', correct: false });
    expect(screen.getByText(/đáp án là [ABC]/)).toBeInTheDocument();
    expect(screen.getByText(c.why)).toBeInTheDocument();
    expect(screen.getByText(c.vi)).toBeInTheDocument();
  });

  it.each(['letter', 'number'])('can be answered with a %s key', (kind) => {
    open();
    const at = within(screen.getByRole('group')).getAllByRole('button').findIndex((b) => b.textContent?.includes(c.right));
    fireEvent.keyDown(window, { key: kind === 'letter' ? 'abc'[at] : String(at + 1) });
    expect(mutate.mock.calls[0]![0]).toMatchObject({ typed: c.right, correct: true });
    expect(screen.getByRole('button', { name: /Tiếp/ })).toHaveFocus();
  });
});
