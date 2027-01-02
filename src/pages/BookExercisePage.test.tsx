import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bookTask, exerciseById, fieldOf, spotText, type GapPart, type SpotPart, type WritePart } from '@/lib/book';
import { practiceOf } from '@/lib/practice/results';
import BookExercisePage from './BookExercisePage';

const Where = () => {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{pathname + search}</p>;
};
const open = (id: string) =>
  render(
    <MemoryRouter initialEntries={[`/grammar/sach/${id}`]}>
      <Routes>
        <Route path="/grammar/sach/:exerciseId" element={<BookExercisePage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
const box = (key: string) => document.querySelector<HTMLInputElement>(`[data-box="${key}"]`)!;
const type = (key: string, value: string) => fireEvent.change(box(key), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
/** the questions, without the lists of reasons inside them */
const row = (n: number) => document.querySelectorAll<HTMLElement>('section > ol > li, section > div > ol > li')[n]!;
const score = (id: string) => practiceOf(bookTask(id));

beforeEach(() => vi.stubGlobal('CSS', { escape: (s: string) => s }));
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('checks a sheet once, keeps what was typed, and then asks only for the wrong ones', () => {
  const items = (exerciseById('1.5')!.parts![0] as GapPart).items;
  const first = open('1.5');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Bài 1.5. Word form in travel advice');
  type('0.1', items[0]!.a[0]!);
  type('0.2', 'nope');
  expect(screen.getByText(/Đã làm 2\/10/)).toBeInTheDocument();
  // leaving the page loses nothing
  first.unmount();
  open('1.5');
  expect(box('0.1').value).toBe(items[0]!.a[0]);
  click('Kiểm tra');
  expect(screen.getByTestId('sheet-result')).toHaveTextContent('Đúng ngay lần đầu 1/10');
  expect(screen.getByText('Điểm cao nhất 1/10')).toBeInTheDocument();
  // every answer with its key and reason right under it
  expect(row(1)).toHaveTextContent(`Đáp án: ${items[1]!.a[0]}`);
  expect(box('0.2')).toBeDisabled();

  click('Làm lại 9 câu sai');
  expect(box('0.1')).toBeDisabled();
  expect(box('0.1').value).toBe(items[0]!.a[0]);
  expect(box('0.2').value).toBe('');
  for (const x of items.slice(1)) type(`0.${x.n}`, x.a[0]!);
  click('Kiểm tra');
  // the score is the first try
  expect(screen.getByTestId('sheet-result')).toHaveTextContent('Đúng ngay lần đầu 1/10');
  expect(screen.getByTestId('sheet-result')).toHaveTextContent('Đã đúng hết');
  expect(score('1.5')).toMatchObject({ best: 1, total: 10 });

  click('Làm lại từ đầu');
  expect(box('0.1').value).toBe('');
});

it('puts a word of the box into the first empty gap', () => {
  open('1.2');
  fireEvent.click(within(screen.getByRole('group', { name: 'Từ cho sẵn' })).getByRole('button', { name: 'itinerary' }));
  fireEvent.click(within(screen.getByRole('group', { name: 'Từ cho sẵn' })).getByRole('button', { name: 'scenic' }));
  expect([box('0.1').value, box('0.2').value]).toEqual(['itinerary', 'scenic']);
});

it('finds the mistake by pressing the word, then typing it right; another word pressed replaces the first', async () => {
  open('1.7');
  const items = (exerciseById('1.7')!.parts![0] as SpotPart).items;
  const { tokens, marks } = spotText(items[0]!.text);
  const bad = tokens.find((t) => t.mark === 0)!;
  const fine = tokens.find((t) => t.pick && t.mark === undefined)!;
  fireEvent.click(within(row(0)).getByRole('button', { name: fine.text }));
  fireEvent.click(within(row(0)).getByRole('button', { name: bad.text }));
  expect(box(fieldOf(0, '1', fine.i))).toBeNull();
  expect(box(fieldOf(0, '1', bad.i))).toHaveFocus();
  type(fieldOf(0, '1', bad.i), marks[0]!.right[0]!);
  // in the second sentence a word that is right is "corrected"
  const second = spotText(items[1]!.text);
  const ok = second.tokens.find((t) => t.pick && t.mark === undefined)!;
  fireEvent.click(within(row(1)).getByRole('button', { name: ok.text }));
  type(fieldOf(0, '2', ok.i), 'abc');
  click('Kiểm tra');
  expect(screen.getByTestId('sheet-result')).toHaveTextContent('Đúng ngay lần đầu 1/15');
  expect(row(1)).toHaveTextContent(`“${ok.text}” không sai`);
  expect(row(1)).toHaveTextContent(second.marks[0]!.right[0]!);
  // the sentence that is right stays as it is, and the learner is brought to the first one that is not
  click('Làm lại 14 câu sai');
  for (const b of within(row(0)).getAllByRole('button')) expect(b).toBeDisabled();
  await waitFor(() => expect(within(row(1)).getAllByRole('button')[0]).toHaveFocus());
  expect(box(fieldOf(0, '2', ok.i))).toBeNull();
});

it('lets the learner keep another correct wording of a sentence, which then counts', () => {
  const x = (exerciseById('2.4')!.parts![0] as WritePart).items[0]!;
  open('2.4');
  type('0.1', `${x.a[0]!.replace(/\.$/, '')} now, as far as I know.`);
  click('Kiểm tra');
  expect(screen.getByTestId('sheet-result')).toHaveTextContent('0/10');
  click('Câu của tôi cũng đúng');
  expect(screen.getByTestId('sheet-result')).toHaveTextContent('Đúng ngay lần đầu 1/10');
  expect(score('2.4')).toMatchObject({ best: 1, total: 10 });
});

it('opens the model of a text only when the learner is done, which finishes the exercise', () => {
  open('3.5');
  expect(screen.queryByText(/tham khảo/i)).toBeNull();
  fireEvent.change(screen.getByLabelText('Câu 1'), { target: { value: 'Many people argue that …' } });
  click('Xong, xem bài mẫu');
  expect(screen.getAllByText(/tham khảo|mẫu/i).length).toBeGreaterThan(0);
  expect(score('3.5')).toMatchObject({ best: 1, total: 1 });
});

it('sends a reading passage to the Reading section', () => {
  open('2.6');
  expect(screen.getByTestId('where')).toHaveTextContent('/ielts/book-units?parts=bk-2-6&mode=practice');
});
