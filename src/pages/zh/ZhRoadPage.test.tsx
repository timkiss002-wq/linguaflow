import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { book, upTo } from '@/lib/hsk/testing';
import ZhRoadPage from './ZhRoadPage';

const state = vi.hoisted(() => ({ learnt: 0, notebook: [] as { language: string; term: string }[], add: vi.fn() }));
vi.mock('@/features/hsk/api', () => ({
  useHskBook: () => ({ data: book }),
  useLearntWords: () => ({ data: [...upTo(state.learnt)].map((word_id) => ({ word_id, status: 'reviewing', lapses: 0 })), error: null }),
  useLearnToday: () => ({ go: vi.fn(), busy: false }),
}));
vi.mock('@/features/vocabulary/api', () => ({
  useVocabulary: () => ({ data: state.notebook }),
  useImportWords: () => ({ mutate: state.add, isPending: false }),
}));

const open = () => render(<MemoryRouter><ZhRoadPage /></MemoryRouter>);
beforeEach(() => {
  state.learnt = 0;
  state.notebook = [];
  state.add.mockReset();
});

describe('/zh/lo-trinh', () => {
  it('shows today as two topics, and the lessons of the stretch with their words', () => {
    state.learnt = 30;
    open();
    const [, , , fourth] = book.lessons;
    expect(screen.getByRole('heading', { name: `Ngày 2: ${book.lessons[2]!.topic} và ${fourth!.topic}` })).toBeInTheDocument();
    expect(screen.getByTestId('zh-road-new1')).toHaveTextContent(`Bài 3: ${book.lessons[2]!.topic}`);
    expect(screen.getByTestId('zh-road-new2')).toHaveTextContent(fourth!.words.map((w) => w.hz).join('、'));
    expect(screen.getByText(`Đã học 30/${book.all.length} từ`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'HSK3 → HSK4 · 34 ngày' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('lesson-1')).toHaveTextContent('10/10');
    expect(screen.getByTestId('lesson-68')).toBeInTheDocument();
    expect(screen.queryByTestId('lesson-69')).toBeNull();
  });

  it('opens on HSK5 once HSK4 is done; the other stretches are a click away', async () => {
    const user = userEvent.setup();
    state.learnt = 680;
    open();
    expect(screen.getByRole('button', { name: 'HSK5 · 74 ngày' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('lesson-69')).toHaveTextContent('0/10');
    await user.click(screen.getByRole('button', { name: 'HSK3 → HSK4 · 34 ngày' }));
    expect(screen.getByTestId('lesson-1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'HSK6 · 88 ngày' }));
    expect(screen.getByTestId('lesson-217')).toHaveTextContent('香肠');
    expect(screen.getByTestId('lesson-392')).toBeInTheDocument();
  });

  it('lists the words taken as known; a forgotten one can be put into the notebook', async () => {
    const user = userEvent.setup();
    const [a, b, c] = book.known[4];
    state.notebook = [{ language: 'zh', term: b!.hz }];
    open();
    expect(screen.getByTestId('known-3')).toHaveTextContent('HSK1–3 · 858 từ');
    const known = within(screen.getByTestId('known-4'));
    expect(known.getByRole('button', { name: b!.hz, hidden: true })).toBeDisabled();
    await user.click(known.getByRole('button', { name: a!.hz, hidden: true }));
    await user.click(known.getByRole('button', { name: c!.hz, hidden: true }));
    await user.click(known.getByRole('button', { name: c!.hz, hidden: true }));
    await user.click(screen.getByRole('button', { name: 'Đưa 1 từ vào Sổ từ để học lại' }));
    expect(state.add.mock.calls[0]![0]).toEqual({ language: 'zh', rows: [expect.objectContaining({ term: a!.hz, reading: a!.py, topic: 'HSK4' })] });
  });
});
