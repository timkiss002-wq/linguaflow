import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import gapJson from '../../../content/zh/gap.json';
import { answersOf, boxOf, readGap, stageOf, type GapItem } from '@/lib/hsk/gap';
import { book, upTo } from '@/lib/hsk/testing';
import { todayKey } from '@/lib/roadmap/plan';
import ZhGapDayPage from './ZhGapDayPage';
import ZhGapPage from './ZhGapPage';

const items = gapJson.items as GapItem[];
// HSK3 and the first lesson of HSK4
const learnt = [...upTo(140)].map((word_id) => ({ word_id, status: 'reviewing', lapses: 0 }));

vi.mock('@/features/hsk/api', () => ({
  useHskBook: () => ({ data: book }),
  useLearntWords: () => ({ data: learnt, error: null }),
  useGapItems: () => ({ data: items, error: null }),
}));
vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), error: null }) }));

const open = (page = <ZhGapDayPage />) => render(<MemoryRouter>{page}</MemoryRouter>);
const card = () => screen.getByTestId('zh-gap');
const current = () => items.find((it) => it.id === card().getAttribute('data-item'))!;
const gap = (n: number) => document.querySelector<HTMLElement>(`[data-gap="${n}"]`)!;
const word = (w: string) => document.querySelector<HTMLElement>(`[data-phrase="${w}"]`)!;
const letter = (it: GapItem, w: string) => 'abcdefgh'[boxOf(it, todayKey()).indexOf(w)]!;

function drag(from: HTMLElement, to: HTMLElement) {
  const data: Record<string, string> = {};
  const dataTransfer = { setData: (k: string, v: string) => (data[k] = v), getData: (k: string) => data[k] ?? '', effectAllowed: '' };
  fireEvent.dragStart(from, { dataTransfer });
  fireEvent.dragOver(to, { dataTransfer });
  fireEvent.drop(to, { dataTransfer });
  fireEvent.dragEnd(from, { dataTransfer });
}

beforeEach(() => localStorage.clear());

describe('/zh/duc-lo/hom-nay', () => {
  it('drag the words in, check, go on; the pinyin and the answer show only after checking', async () => {
    const user = userEvent.setup();
    open();
    const it1 = current();
    expect(screen.getByText('Câu 1/3')).toBeInTheDocument();
    expect(card()).toHaveTextContent(it1.vi);
    expect(card()).not.toHaveTextContent(it1.py);
    answersOf(it1).forEach((w, i) => drag(word(w), gap(i + 1)));
    // everything is filled in: Enter checks, Enter goes on
    expect(screen.getByRole('button', { name: 'Kiểm tra' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(gap(1)).toHaveAttribute('data-mark', 'right');
    expect(card()).toHaveTextContent(it1.py);
    expect(readGap().cards[it1.id]).toMatchObject({ box: 1, wrong: 0 });
    expect(screen.getByRole('button', { name: 'Câu tiếp' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Câu 2/3')).toBeInTheDocument();
    expect(current().id).not.toBe(it1.id);
  });

  it('a wrong gap counts as wrong, and has to be filled with the right word before going on', async () => {
    const user = userEvent.setup();
    open();
    const it1 = current();
    const [a, ...rest] = answersOf(it1) as [string, ...string[]];
    const spare = it1.more[0]!;
    await user.click(word(spare));
    await user.click(gap(1));
    rest.forEach((w, i) => drag(word(w), gap(i + 2)));
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(readGap().cards[it1.id]).toMatchObject({ box: 0, wrong: 1 });
    expect(gap(1)).not.toHaveAttribute('data-mark');
    expect(gap(2)).toHaveAttribute('data-mark', 'right');
    expect(within(screen.getByTestId('zh-gap-answer')).getByText('(bạn chọn nhầm)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Câu tiếp' })).toBeNull();
    // the same wrong word does not stay in the gap
    drag(word(spare), gap(1));
    expect(gap(1)).toHaveTextContent('1');
    expect(word(spare)).toHaveAttribute('aria-disabled', 'false');
    await user.keyboard(letter(it1, a));
    expect(gap(1)).toHaveAttribute('data-mark', 'right');
    await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    // fixing it does not change the result
    expect(readGap().cards[it1.id]!.box).toBe(0);
  });

  it('tells a word in the wrong gap from a word that does not belong', async () => {
    const user = userEvent.setup();
    open();
    const [a, b] = answersOf(current()) as [string, string];
    drag(word(b), gap(1));
    drag(word(a), gap(2));
    await user.click(screen.getByRole('button', { name: answersOf(current()).length > 2 ? /Chưa biết/ : 'Kiểm tra' }));
    expect(screen.getAllByText('(bạn đặt nhầm ô)')).toHaveLength(2);
    expect(screen.queryByText('(bạn chọn nhầm)')).toBeNull();
  });

  it('is done after 3 sentences, keeps its place when the page is left, and offers 3 more', async () => {
    const user = userEvent.setup();
    const first = open();
    const solve = async () => {
      const it = current();
      for (const w of answersOf(it)) await user.keyboard(letter(it, w));
      await user.keyboard('{Enter}');
      await user.click(screen.getByRole('button', { name: 'Câu tiếp' }));
    };
    await solve();
    // an empty check chooses the empty gap; "Chưa biết" shows the answer and counts as wrong
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(gap(1)).toHaveAttribute('aria-pressed', 'true');
    const second = current();
    await user.click(screen.getByRole('button', { name: /Chưa biết/ }));
    expect(card()).toHaveTextContent(second.py);
    first.unmount();

    open();
    expect(screen.getByText('Câu 3/3')).toBeInTheDocument();
    await solve();
    const done = screen.getByTestId('zh-gap-done');
    expect(done).toHaveTextContent('Xong 3 câu');
    expect(done).toHaveTextContent('Câu có ô sai hôm nay (1)');
    expect(done).toHaveTextContent(second.vi);
    await user.click(screen.getByRole('button', { name: /Làm thêm 3 câu/ }));
    expect(screen.getByText('Câu 4/6')).toBeInTheDocument();
  });
});

describe('/zh/duc-lo', () => {
  it('shows the results by group and which words open more sentences', async () => {
    const user = userEvent.setup();
    const day = open();
    const it1 = current();
    for (const w of answersOf(it1)) await user.keyboard(letter(it1, w));
    await user.keyboard('{Enter}');
    day.unmount();

    open(<ZhGapPage />);
    expect(screen.getByRole('button', { name: 'Tất cả (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đúng (1)' })).toBeInTheDocument();
    expect(screen.getByText(it1.vi)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Còn sai (0)' }));
    expect(screen.queryByText(it1.vi)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Theo chặng của lộ trình' }));
    const size = (stage: number) => items.filter((it) => stageOf(it, book) === stage).length;
    // made of words known before; HSK3, learnt; HSK4 part 1, 10 words in; part 2, not begun
    expect(screen.getByTestId('stage-0')).toHaveTextContent(`mở ${size(0)}/${size(0)} câu`);
    expect(screen.getByTestId('stage-1')).toHaveTextContent('HSK3');
    expect(screen.getByTestId('stage-1')).toHaveTextContent(`mở ${size(1)}/${size(1)} câu`);
    expect(screen.getByTestId('stage-2')).toHaveTextContent('Đang học');
    expect(screen.getByTestId('stage-2')).toHaveTextContent('Đã học 10/110 từ');
    expect(screen.getByTestId('stage-3')).toHaveTextContent('Chưa mở');
    expect(screen.getByTestId('stage-3')).toHaveTextContent(`mở 0/${size(3)} câu`);
  });
});
