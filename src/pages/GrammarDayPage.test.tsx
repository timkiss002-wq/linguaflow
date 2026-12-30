import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { heardScenes, itemsOf, pointById, readWays, sceneById, sentenceOf, wrongPoints } from '@/lib/grammar-ways';
vi.mock('@/features/profile/api', () => ({ useProfile: () => ({ data: undefined }) }));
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

it('conversation: no score is shown, a slip is said back the right way, and its point comes back later', async () => {
  const items = open('2027-01-01').flatMap((i) => (i.way === 'chat' ? [i] : []));
  const scene = sceneById(readWays().days['2027-01-01']!.scene)!;
  expect(items).toHaveLength(scene.turns.length);
  click('Bắt đầu trò chuyện');
  for (const [n, t] of scene.turns.entries()) {
    const pick = n === 0 ? t.wrong : t.right;
    await act(async () => void fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent!.slice(1) === pick)!));
    if (n === 0) expect(screen.getByText(t.recast)).toBeInTheDocument();
    await act(async () => click('Mình nói theo rồi'));
  }
  expect(screen.getByText(scene.end)).toBeInTheDocument();
  click(`Tạm biệt ${scene.who}`);
  const end = screen.getByTestId('grammar-day-result');
  expect(end).toHaveTextContent(scene.turns[0]!.phrases[0]![0]);
  // the summary: the grammar that was used, the slip first, and the sentence patterns
  expect(end).toHaveTextContent('Ngữ pháp vừa dùng');
  expect(end.querySelector('li')).toHaveTextContent(pointById(scene.turns[0]!.point)!.name);
  expect(end.querySelector('li')).toHaveTextContent('Nên xem lại');
  expect(screen.getAllByText('Nên xem lại')).toHaveLength(1);
  for (const p of scene.patterns) expect(end).toHaveTextContent(p.form);
  expect(heardScenes(readWays()).map((h) => h.scene.id)).toEqual([scene.id]);
  expect(end.textContent).not.toMatch(/\d+\/\d+|sai/i);
  expect(wrongPoints(readWays()).map((w) => w.point.id)).toEqual([scene.turns[0]!.point]);
});
