import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { itemsOf, readWays, sentenceOf, wrongPoints } from '@/lib/grammar-ways';
import GrammarDayPage from './GrammarDayPage';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});
function open(date: string) {
  vi.setSystemTime(new Date(`${date}T09:00:00`));
  render(
    <MemoryRouter initialEntries={[`/ngu-phap/${date}`]}>
      <Routes>
        <Route path="/ngu-phap/:date" element={<GrammarDayPage />} />
      </Routes>
    </MemoryRouter>,
  );
  return itemsOf(readWays().days[date]!);
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const enter = (label: string) => fireEvent.keyDown(screen.getByLabelText(label), { key: 'Enter' });

it('sentence cards: choose, fill, type; a wrong choice marks the point as still wrong', () => {
  const items = open('2026-12-30').flatMap((i) => (i.way === 'cards' ? [i] : []));
  items.forEach((i, n) => {
    const pick = n === 0 ? i.card.wrong : i.card.answer;
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent!.slice(1) === pick)!);
    click('Tiếp');
  });
  for (const i of items) {
    type('Chỗ trống', i.card.answer);
    enter('Chỗ trống');
    enter('Chỗ trống');
  }
  for (const i of items) {
    type('Câu tiếng Anh', sentenceOf(i.card));
    enter('Câu tiếng Anh');
    enter('Câu tiếng Anh');
  }
  expect(screen.getByTestId('grammar-day-result')).toHaveTextContent(`${items.length - 1}/${items.length}`);
  expect(wrongPoints(readWays()).map((w) => w.point.id)).toEqual([items[0]!.point.id]);
  expect(screen.getByTestId('grammar-day-result')).toHaveTextContent('Bắt lỗi');
});

it('find the mistake: the right word and its correction count; not knowing shows the answer, which is typed before going on', () => {
  const items = open('2026-12-31').flatMap((i) => (i.way === 'errors' ? [i] : []));
  click('Chưa biết — xem đáp án');
  type('Sửa thành', items[0]!.error.right[0]!);
  enter('Sửa thành');
  for (const i of items.slice(1)) {
    const at = i.error.before.split(/\s+/).filter(Boolean).length;
    act(() => void fireEvent.keyDown(window, { key: String(at + 1) }));
    type('Sửa thành', i.error.right[0]!);
    enter('Sửa thành');
    enter('Sửa thành');
  }
  expect(screen.getByTestId('grammar-day-result')).toHaveTextContent(`${items.length - 1}/${items.length}`);
});

it('chat: a wrong answer is answered again and counts once', () => {
  const items = open('2027-01-01').flatMap((i) => (i.way === 'chat' ? [i] : []));
  const answer = (t: string) => fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent!.slice(1) === t)!);
  answer(items[0]!.line.wrong);
  items.forEach((i, n) => {
    answer(i.line.right);
    if (items[n + 1]?.point.id !== i.point.id) click(/Đoạn chat tiếp|Xem kết quả/);
  });
  expect(screen.getByTestId('grammar-day-result')).toHaveTextContent(`${items.length - 1}/${items.length}`);
});
