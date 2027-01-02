import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { bookTask } from '@/lib/book';
import { quizTask } from '@/lib/grammar/structures';
import { savePractice } from '@/lib/practice/results';
import GrammarPage from './GrammarPage';
import StructurePage from './StructurePage';

vi.mock('@/features/ielts/api', () => ({
  useIeltsAttempts: () => ({
    data: [{ test_id: 'book-units', parts: ['bk-2-6'], results: [...Array(12).keys()].map((i) => ({ n: i + 1, part: 'bk-2-6', type: 'gap', answer: '', mark: i < 9 ? 'correct' : 'wrong' })) }],
  }),
}));
vi.mock('@/features/profile/api', () => ({ useProfile: () => ({ data: undefined }) }));

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/grammar" element={<GrammarPage />} />
        <Route path="/grammar/:topicId" element={<StructurePage />} />
      </Routes>
    </MemoryRouter>,
  );
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const rows = () => [...document.querySelectorAll('[data-exercise]')].map((r) => r.getAttribute('data-exercise'));

afterEach(() => localStorage.clear());

it('lists the 80 exercises of the coursebook with their best scores, also of the reading passages', () => {
  savePractice(bookTask('1.5'), 8, 10);
  open('/grammar');
  expect(rows()).toHaveLength(80);
  expect(screen.getByText(/Đã làm 2\/80 bài/)).toBeInTheDocument();
  expect(document.querySelector('[data-exercise="1.5"]')).toHaveTextContent('8/10');
  expect(document.querySelector('[data-exercise="2.6"]')).toHaveTextContent('9/12');
  expect(document.querySelector('[data-exercise="2.6"]')).toHaveAttribute('href', '/ielts/book-units?parts=bk-2-6&mode=practice');
  press(/^Bài bạn gửi/);
  expect(rows()).toEqual(['1.5', '1.6', '1.7', '2.4', '3.5', '4.7', '5.4', '5.6', '7.5', '8.5', '8.7']);
});

it('shows the 20 structures, and opens with the view used last', () => {
  savePractice(quizTask('passive-voice'), 7, 10);
  const { unmount } = open('/grammar');
  press('Cấu trúc IELTS');
  expect(document.querySelectorAll('[data-structure]')).toHaveLength(20);
  expect(document.querySelector('[data-structure="passive-voice"]')).toHaveTextContent('7/10');
  unmount();
  open('/grammar');
  expect(screen.getByRole('button', { name: 'Cấu trúc IELTS', pressed: true })).toBeInTheDocument();
});

it('a structure has its formulas, its exercises and a link to the ZIM lesson; the link of a deleted topic leads to it', () => {
  open('/grammar/passive');
  expect(screen.getByRole('heading', { level: 1, name: 'Câu bị động' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Trắc nghiệm/, pressed: true })).toHaveTextContent('10 câu');
  press(/Viết lại câu/);
  expect(screen.getByLabelText('Câu của bạn')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^IELTS Writing Task 2/ })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/zim\.vn\//));
});
