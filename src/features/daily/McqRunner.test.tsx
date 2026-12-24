import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Mcq } from '@/lib/practice-daily';
import { McqRunner } from './McqRunner';

const items: Mcq[] = [
  { id: 't:1', label: 'CLOSEST', q: 'Try to <u>curb</u> your spending.', o: ['raise', 'limit', 'plan', 'share'], g: ['tăng', 'hạn chế', 'lên kế hoạch', 'chia sẻ'], a: 1, w: 'curb = limit' },
  { id: 't:2', label: 'Ngữ pháp', q: 'She ______ here.', o: ['work', 'works'], a: 1, w: 'she + V-s' },
];

beforeEach(() => localStorage.clear());

it('underlines the word asked about and shows what the options mean only after answering', async () => {
  const user = userEvent.setup();
  render(<McqRunner items={items} onFinish={() => {}} />);
  expect(screen.getByTestId('mcq-question')).toHaveTextContent('Try to curb your spending.');
  expect(screen.getByText('curb').tagName).toBe('U');
  expect(screen.queryByText('hạn chế')).toBeNull();
  await user.keyboard('2');
  expect(screen.getByText('hạn chế')).toBeInTheDocument();
  expect(screen.getByText('chia sẻ')).toBeInTheDocument();
});

it('tells which question is on screen, and when it is answered', async () => {
  const user = userEvent.setup();
  const onStep = vi.fn();
  render(<McqRunner items={items} onFinish={() => {}} onStep={onStep} />);
  await user.keyboard('2{Enter}2{Enter}');
  expect(onStep.mock.calls).toEqual([['t:1', false], ['t:1', true], ['t:2', false], ['t:2', true], [null, false]]);
});

it('stops at the result when the last question is left with Enter, so the wrong answers can be read', async () => {
  const user = userEvent.setup();
  const onFinish = vi.fn();
  render(<McqRunner items={items} onFinish={onFinish} />);
  // the focus is on the page, not on "Câu tiếp", as after selecting some text
  await user.keyboard('1{Enter}1');
  (document.activeElement as HTMLElement).blur();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('heading', { name: '0/2 câu đúng ngay lần đầu' })).toBeInTheDocument();
  expect(onFinish).toHaveBeenCalledExactlyOnceWith(0, 2, false);
  await user.keyboard('{Enter}');
  expect(screen.getByText('Làm lại câu sai')).toBeInTheDocument();
});
