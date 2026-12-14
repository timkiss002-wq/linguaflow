import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { blanksOf, itemById, readStore } from '@/lib/gapfill';
import { GapRunner } from './GapRunner';

const DATE = '2026-12-07';
const ids = ['complex-1', 'complex-2'];
/** the words to type, one per box, in order */
const words = (id: string) => blanksOf(itemById(id)!).flatMap((b) => b.a[0]!.split(' '));
const boxes = () => screen.getAllByRole('textbox') as HTMLInputElement[];
const fill = (values: string[]) => values.forEach((v, n) => fireEvent.change(boxes()[n]!, { target: { value: v } }));
const enter = (n: number) => fireEvent.keyDown(boxes()[n]!, { key: 'Enter' });

describe('GapRunner', () => {
  beforeEach(() => localStorage.clear());

  it('has one box per word, moves on when a word is typed to its length, and a wrong blank must be fixed', () => {
    const onFinish = vi.fn();
    render(<GapRunner date={DATE} ids={ids} fresh={ids} opened="complex" onFinish={onFinish} />);
    expect(screen.getByText(/Mặc dù giáo dục miễn phí/)).toBeInTheDocument();
    expect(screen.getByText(/Cấu trúc mới hôm nay: Câu phức/)).toBeInTheDocument();
    expect(screen.queryByText(/substantial/)).not.toBeInTheDocument();
    // "free education" is two boxes
    expect(screen.getByLabelText('Ô trống 1, từ 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Ô trống 1, từ 2')).toBeInTheDocument();
    const w1 = words('complex-1');
    expect(boxes()).toHaveLength(w1.length);

    const typed = [...w1];
    typed[3] = 'big'; // "substantial" wrong
    fill(typed);
    enter(w1.length - 1);
    expect(screen.getByText(/Câu đúng:/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Câu tiếp/ })).not.toBeInTheDocument();

    fireEvent.change(boxes()[3]!, { target: { value: w1[3] } });
    // typed right → green at once, the next sentence is one click away
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    expect(readStore().cards['complex-1']).toMatchObject({ box: 0, due: '2026-12-08' });
    expect(screen.getByText(/Vì học phí đã tăng mạnh/)).toBeInTheDocument();

    // "have risen" is two boxes too
    expect(screen.getByLabelText('Ô trống 1, từ 2')).toBeInTheDocument();
    const w2 = words('complex-2');
    fill(w2);
    enter(w2.length - 1);
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    expect(readStore().cards['complex-2']).toMatchObject({ box: 1, due: '2026-12-09' });

    const total = blanksOf(itemById('complex-1')!).length + blanksOf(itemById('complex-2')!).length;
    expect(onFinish).toHaveBeenCalledWith(total - 1, total, true);
    expect(screen.getByText(/Câu có ô sai hôm nay \(1\)/)).toBeInTheDocument();
  });

  it('shows the answer without typing anything, counts it as wrong and still asks to type it right', () => {
    render(<GapRunner date={DATE} ids={['complex-1']} fresh={[]} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Chưa biết — xem đáp án/ }));
    expect(screen.getByText(/Câu đúng:/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Câu tiếp/ })).not.toBeInTheDocument();
    const w1 = words('complex-1');
    fill(w1);
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    expect(readStore().cards['complex-1']).toMatchObject({ box: 0, due: '2026-12-08' });
  });

  it('jumps to the next box when a word reaches its length, or on space', () => {
    render(<GapRunner date={DATE} ids={['complex-1']} fresh={[]} onFinish={() => {}} />);
    fireEvent.change(boxes()[0]!, { target: { value: 'free' } });
    return new Promise<void>((done) =>
      setTimeout(() => {
        expect(boxes()[1]).toHaveFocus();
        fireEvent.change(boxes()[1]!, { target: { value: 'edu' } });
        fireEvent.keyDown(boxes()[1]!, { key: ' ' });
        setTimeout(() => {
          expect(boxes()[2]).toHaveFocus();
          done();
        }, 5);
      }, 5),
    );
  });

  it('does not check while a box is still empty', () => {
    render(<GapRunner date={DATE} ids={['complex-1']} fresh={[]} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.queryByText(/Câu đúng:/)).not.toBeInTheDocument();
  });

  it('keeps the progress of the day when the page is left', () => {
    const { unmount } = render(<GapRunner date={DATE} ids={ids} fresh={ids} onFinish={() => {}} />);
    fill(words('complex-1'));
    enter(words('complex-1').length - 1);
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    unmount();
    render(<GapRunner date={DATE} ids={ids} fresh={ids} onFinish={() => {}} />);
    expect(screen.getByText(/Vì học phí đã tăng mạnh/)).toBeInTheDocument();
    expect(screen.getByText(/Câu 2\/2/)).toBeInTheDocument();
  });
});
