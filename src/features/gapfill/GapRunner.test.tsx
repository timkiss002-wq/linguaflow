import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { blanksOf, itemById, readStore } from '@/lib/gapfill';
import { GapRunner } from './GapRunner';

const DATE = '2026-12-07';
const ids = ['complex-1', 'complex-2'];
const answers = (id: string) => blanksOf(itemById(id)!).map((b) => b.a[0]!);
const type = (values: string[]) =>
  values.forEach((v, i) => {
    fireEvent.change(screen.getByLabelText(`Ô trống ${i + 1}`), { target: { value: v } });
  });
const enter = (i: number) => fireEvent.keyDown(screen.getByLabelText(`Ô trống ${i + 1}`), { key: 'Enter' });

describe('GapRunner', () => {
  beforeEach(() => localStorage.clear());

  it('shows the Vietnamese sentence and blanks without hints; Enter walks the blanks, checks, then a wrong blank must be fixed', () => {
    const onFinish = vi.fn();
    render(<GapRunner date={DATE} ids={ids} fresh={ids} opened="complex" onFinish={onFinish} />);
    expect(screen.getByText(/Mặc dù giáo dục miễn phí/)).toBeInTheDocument();
    expect(screen.getByText(/Cấu trúc mới hôm nay: Câu phức/)).toBeInTheDocument();
    // no answer is visible before checking
    expect(screen.queryByText(/substantial/)).not.toBeInTheDocument();

    const a1 = answers('complex-1');
    const typed = [...a1];
    typed[2] = 'big'; // one wrong blank
    type(typed);
    enter(0); // → next blank, no check yet
    expect(screen.queryByText(/Câu đúng:/)).not.toBeInTheDocument();
    enter(a1.length - 1); // last blank: check
    expect(screen.getByText(/Câu đúng:/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Câu tiếp/ })).not.toBeInTheDocument();
    // fix the wrong blank, check again → next sentence; a mistake on the first try → due again tomorrow
    fireEvent.change(screen.getByLabelText('Ô trống 3'), { target: { value: a1[2] } });
    enter(2);
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    expect(readStore().cards['complex-1']).toMatchObject({ box: 0, due: '2026-12-08' });
    expect(screen.getByText(/Vì học phí đã tăng mạnh/)).toBeInTheDocument();

    const a2 = answers('complex-2');
    type(a2);
    enter(a2.length - 1);
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    expect(readStore().cards['complex-2']).toMatchObject({ box: 1, due: '2026-12-09' });

    const total = a1.length + a2.length;
    expect(onFinish).toHaveBeenCalledWith(total - 1, total, true);
    expect(screen.getByText(/Câu có ô sai hôm nay \(1\)/)).toBeInTheDocument();
  });

  it('accepts another right word for a blank ("Từ của mình cũng đúng") as right on the first try', () => {
    const onFinish = vi.fn();
    render(<GapRunner date={DATE} ids={['complex-1']} fresh={[]} onFinish={onFinish} />);
    const a1 = answers('complex-1');
    type(a1.map((v, i) => (i === 1 ? 'needs' : v)));
    enter(a1.length - 1);
    fireEvent.click(screen.getByRole('button', { name: 'Từ của mình cũng đúng' }));
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    expect(onFinish).toHaveBeenCalledWith(a1.length, a1.length, true);
    expect(readStore().cards['complex-1']).toMatchObject({ box: 1 });
  });

  it('keeps the progress of the day when the page is left', () => {
    const { unmount } = render(<GapRunner date={DATE} ids={ids} fresh={ids} onFinish={() => {}} />);
    type(answers('complex-1'));
    enter(answers('complex-1').length - 1);
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    unmount();
    render(<GapRunner date={DATE} ids={ids} fresh={ids} onFinish={() => {}} />);
    expect(screen.getByText(/Vì học phí đã tăng mạnh/)).toBeInTheDocument();
    expect(screen.getByText(/Câu 2\/2/)).toBeInTheDocument();
  });
});
