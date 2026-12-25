import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import hsk4 from '../../../content/zh/hsk4.json';
import { readArrange } from '@/lib/hsk/arrange';
import { POINTS, sentenceById } from '@/lib/hsk/grammar';
import { makeBook, type HskWord } from '@/lib/hsk/words';
import ZhArrangeDayPage from './ZhArrangeDayPage';
import ZhGrammarPage from './ZhGrammarPage';

const learnt = hsk4.words.slice(0, 140).map((w) => ({ word_id: w.id, status: 'reviewing', lapses: 0 }));
vi.mock('@/features/hsk/api', () => ({
  useHskBook: () => ({ data: makeBook(hsk4.words as HskWord[]) }),
  useLearntWords: () => ({ data: learnt, error: null }),
}));
vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), error: null }) }));

const open = (page = <ZhArrangeDayPage />) => render(<MemoryRouter>{page}</MemoryRouter>);
const card = () => screen.getByTestId('zh-arrange');
const current = () => sentenceById(card().getAttribute('data-item')!)!;
const line = () => document.querySelector<HTMLElement>('[data-line]')!;
const laid = () => [...document.querySelectorAll('[data-laid]')].map((x) => x.textContent);
const free = (text: string) => [...document.querySelectorAll<HTMLElement>('[data-piece][aria-disabled="false"]')].find((x) => x.textContent!.slice(1) === text)!;
function drag(from: HTMLElement, to: HTMLElement) {
  const data: Record<string, string> = {};
  const dataTransfer = { setData: (k: string, v: string) => (data[k] = v), getData: (k: string) => data[k] ?? '', effectAllowed: '' };
  fireEvent.dragStart(from, { dataTransfer });
  fireEvent.dragOver(to, { dataTransfer });
  fireEvent.drop(to, { dataTransfer });
  fireEvent.dragEnd(from, { dataTransfer });
}
const start = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Xếp 5 câu' }));
const solve = async (user: ReturnType<typeof userEvent.setup>) => {
  for (const p of current().parts) await user.click(free(p));
  await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
  await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
};
beforeEach(() => localStorage.clear());

describe('/zh/ngu-phap/hom-nay', () => {
  it('teaches the point first, then the pieces are dragged into a sentence', async () => {
    const user = userEvent.setup();
    open();
    const point = POINTS[0]!;
    expect(screen.getByTestId('point-lesson')).toHaveTextContent(point.pattern);
    expect(screen.getByTestId('point-lesson')).toHaveTextContent(point.examples[0]!.zh);
    expect(screen.queryByTestId('zh-arrange')).toBeNull();
    await start(user);
    const s = current();
    expect(card()).toHaveTextContent(s.vi);
    expect(card()).not.toHaveTextContent(s.py);
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled();
    for (const p of s.parts) drag(free(p), line());
    expect(laid()).toEqual(s.parts);
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(card()).toHaveTextContent('Đúng ngay lần đầu');
    expect(card()).toHaveTextContent(s.py);
    expect(card()).toHaveTextContent(point.note);
    expect(readArrange().cards[s.id]).toMatchObject({ box: 1, wrong: 0 });
    await user.keyboard('{Enter}');
    expect(screen.getByText('Câu 2/5')).toBeInTheDocument();
  });

  it('a wrong order counts as wrong and has to be put right before going on', async () => {
    const user = userEvent.setup();
    open();
    await start(user);
    const s = current();
    for (const p of [...s.parts].reverse()) await user.click(free(p));
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(readArrange().cards[s.id]).toMatchObject({ box: 0, wrong: 1 });
    expect(card()).toHaveTextContent(s.zh);
    expect(screen.queryByRole('button', { name: 'Câu tiếp' })).toBeNull();
    while (laid().length) await user.keyboard('{Backspace}');
    for (const p of s.parts) await user.keyboard(free(p).textContent![0]!);
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    expect(readArrange().cards[s.id]!.box).toBe(0);
    expect(screen.getByText('Câu 2/5')).toBeInTheDocument();
  });

  it('keeps its place when left, ends after 5 and lists what was wrong', async () => {
    const user = userEvent.setup();
    const page = open();
    await start(user);
    await solve(user);
    const wrong = current();
    await user.click(screen.getByRole('button', { name: /Chưa biết/ }));
    page.unmount();
    open();
    // the lesson is not shown again
    expect(screen.getByText('Câu 3/5')).toBeInTheDocument();
    await solve(user);
    await solve(user);
    await solve(user);
    const done = screen.getByTestId('zh-arrange-done');
    expect(done).toHaveTextContent('Xong 5 câu · đúng ngay lần đầu 4/5');
    expect(done).toHaveTextContent(wrong.zh);
    expect(screen.getByRole('button', { name: /Làm thêm/ })).toBeInTheDocument();
  });
});

describe('/zh/ngu-phap', () => {
  it('shows every point, what was learnt and the results; a point can be practised freely', async () => {
    const user = userEvent.setup();
    const day = open();
    await start(user);
    const s = current();
    await solve(user);
    day.unmount();
    open(<ZhGrammarPage />);
    expect(screen.getAllByTestId('grammar-point')).toHaveLength(POINTS.length);
    expect(screen.getAllByText('Đã học')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Bảng kết quả' }));
    expect(screen.getByText(s.zh)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /điểm ngữ pháp/ }));
    const saved = JSON.stringify(readArrange());
    await user.click(screen.getAllByRole('button', { name: /^Sắp xếp câu/ })[0]!);
    await solve(user);
    expect(JSON.stringify(readArrange())).toBe(saved);
    await user.click(screen.getByRole('button', { name: 'Thoát' }));
    expect(screen.getAllByTestId('grammar-point')).toHaveLength(POINTS.length);
  });
});
