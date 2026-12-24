import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readWrong } from '@/lib/practice-daily';
import { VOCAB_SETS } from '@/lib/vocab-context';
import { SummaryDrag } from './SummaryDrag';

const set = VOCAB_SETS[0]!;
const { questions, box } = set.summary;
const spare = box.map((b) => b.t).filter((t) => !questions.some((q) => q.answer === t));
const letter = (phrase: string) => 'abcdefghijk'[box.findIndex((b) => b.t === phrase)]!;
const gap = (n: number) => document.querySelector<HTMLElement>(`[data-gap="${n}"]`)!;
const phrase = (t: string) => document.querySelector<HTMLElement>(`[data-phrase="${t}"]`)!;

/** jsdom has no DataTransfer */
function transfer() {
  const data: Record<string, string> = {};
  return { setData: (k: string, v: string) => (data[k] = v), getData: (k: string) => data[k] ?? '', effectAllowed: '' };
}
function drag(from: HTMLElement, to: HTMLElement) {
  const dataTransfer = transfer();
  fireEvent.dragStart(from, { dataTransfer });
  fireEvent.dragOver(to, { dataTransfer });
  fireEvent.drop(to, { dataTransfer });
  fireEvent.dragEnd(from, { dataTransfer });
}

beforeEach(() => localStorage.clear());

describe('SummaryDrag', () => {
  it('fills gaps by dragging, by phrase then gap, and by gap then phrase', async () => {
    const user = userEvent.setup();
    render(<SummaryDrag set={set} onFinish={() => {}} />);
    drag(phrase('dull activities'), gap(29));
    expect(gap(29)).toHaveTextContent('dull activities');
    expect(phrase('dull activities')).toHaveAttribute('aria-disabled', 'true');

    await user.click(phrase('high standards'));
    await user.click(gap(30));
    expect(gap(30)).toHaveTextContent('high standards');

    await user.click(gap(33));
    await user.click(phrase('mental suffering'));
    expect(gap(33)).toHaveTextContent('mental suffering');

    // gap onto gap swaps; back into the box empties
    drag(gap(30), gap(29));
    expect(gap(29)).toHaveTextContent('high standards');
    expect(gap(30)).toHaveTextContent('dull activities');
    drag(gap(30), screen.getByRole('group', { name: 'Các đáp án' }));
    expect(gap(30)).toHaveTextContent('30');
    expect(phrase('dull activities')).toHaveAttribute('aria-disabled', 'false');

    // clicking a filled gap takes the phrase out
    await user.click(gap(29));
    expect(gap(29)).toHaveTextContent('29');
  });

  it('is done with the keyboard: letters fill in order, Backspace empties the chosen gap, Enter checks', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<SummaryDrag set={set} onFinish={onFinish} />);
    await user.keyboard(letter(spare[0]!));
    expect(gap(29)).toHaveTextContent(spare[0]!);
    await user.keyboard('{Backspace}');
    expect(gap(29)).toHaveTextContent(spare[0]!);
    await user.keyboard('{ArrowRight}{Backspace}');
    expect(gap(29)).toHaveTextContent('29');
    for (const q of questions) await user.keyboard(letter(q.answer));
    await user.keyboard('{Enter}');
    expect(onFinish).toHaveBeenCalledExactlyOnceWith(6, 6, true);
    expect(screen.getByTestId('summary-result')).toHaveTextContent('6/6 câu đúng ngay lần đầu');
    expect(readWrong()).toEqual({});
  });

  it('shows the answers with their sentences, then asks only for the wrong gaps again', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<SummaryDrag set={set} onFinish={onFinish} />);
    // two right, one wrong, three empty
    await user.keyboard(letter(questions[0]!.answer) + letter(questions[1]!.answer) + letter(spare[0]!));
    await user.click(screen.getByRole('button', { name: 'Kiểm tra (còn 3 ô trống)' }));
    expect(onFinish).toHaveBeenLastCalledWith(2, 6, false);
    expect(Object.keys(readWrong())).toEqual(['vb1:31', 'vb1:32', 'vb1:33', 'vb1:34']);
    expect(gap(29)).toHaveAttribute('data-mark', 'right');
    expect(gap(31)).toHaveAttribute('data-mark', 'wrong');
    expect(gap(31)).toHaveTextContent(questions[2]!.answer);
    const first = document.querySelector<HTMLElement>('[data-feedback="29"]')!;
    expect(within(first).getByText('tedious')).toBeInTheDocument();
    expect(within(first).getByRole('button', { name: 'Đoạn B, câu 2' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Làm lại 4 câu sai' }));
    // the right ones stay and cannot be taken out
    await user.click(gap(29));
    expect(gap(29)).toHaveTextContent(questions[0]!.answer);
    expect(gap(31)).toHaveTextContent('31');
    for (const q of questions.slice(2)) await user.keyboard(letter(q.answer));
    await user.keyboard('{Enter}');
    // the score stays that of the first try
    expect(onFinish).toHaveBeenLastCalledWith(2, 6, true);
    expect(screen.getByTestId('summary-result')).toHaveTextContent('Đạt yêu cầu');
    expect(screen.queryByRole('button', { name: /Làm lại/ })).toBeNull();
  });
});
