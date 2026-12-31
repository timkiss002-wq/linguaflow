import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LETTERS, SESSIONS, listeningDone, openDay, readStore, record, rightAnswer, segmentsOf, type Segment } from '@/lib/listening';
vi.mock('@/features/profile/api', () => ({ useProfile: () => ({ data: undefined }) }));
import ListeningDayPage from './ListeningDayPage';

const DATE = '2026-12-31';
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${DATE}T09:00:00`));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue(undefined);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const press = (key: string) => fireEvent.keyDown(window, { key });
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/luyen-nghe/bai/:sessionId" element={<ListeningDayPage />} />
        <Route path="/luyen-nghe/:date" element={<ListeningDayPage />} />
      </Routes>
    </MemoryRouter>,
  );
const type = (g: Segment, x: string) => {
  fireEvent.change(screen.getByLabelText(`Câu ${g.numbers[0]}`), { target: { value: x } });
  click('Trả lời');
};
const script = () => screen.queryByRole('list', { name: /Lời thoại/ });

it('shows the sheet first, hides the words until the answer, gives a second try, and keeps the first answer', () => {
  open(`/luyen-nghe/${DATE}`);
  const segments = segmentsOf(openDay(DATE));
  expect(screen.getByText('Questions 21–25')).toBeTruthy();
  expect(screen.getByText('Complete the notes below.')).toBeTruthy();
  click('Bắt đầu nghe');
  segments.forEach((g, i) => {
    expect(script()).toBeNull();
    if (i === 0) {
      type(g, 'music');
      expect(screen.getByText(/Chưa đúng/)).toBeTruthy();
    }
    if (i === 1) {
      // a slip of spelling is not a wrong answer
      type(g, 'question');
      expect(screen.getByText(/Gần đúng/)).toBeTruthy();
      expect(readStore().tries[g.id]).toBeUndefined();
    }
    type(g, rightAnswer(g.q));
    expect(script()!.textContent).toContain(g.lines[0]!.text);
    click(i + 1 < segments.length ? 'Đoạn tiếp' : 'Xem kết quả');
  });
  expect(screen.getByTestId('listening-result').textContent).toContain('4/5');
  expect(readStore().tries[segments[0]!.id]!.right).toBe(false);
  expect(listeningDone(DATE, DATE)).toBe(true);
});

it.each(['match', 'map', 'choice'] as const)('answers a whole %s sheet with the keyboard', (kind) => {
  const session = SESSIONS.find((s) => s.paper.kind === kind)!;
  open(`/luyen-nghe/bai/${session.id}`);
  click('Bắt đầu nghe');
  session.segments.forEach((g, i) => {
    press(rightAnswer(g.q).toLowerCase());
    expect(screen.getByText('Đúng ngay lần đầu.')).toBeTruthy();
    click(i + 1 < session.segments.length ? 'Đoạn tiếp' : 'Xem kết quả');
  });
  expect(screen.getByTestId('listening-result').textContent).toContain('5/5');
});

it('keeps the half that was right when one of two answers is wrong', () => {
  const session = SESSIONS.find((s) => s.segments[0]!.q.kind === 'two')!;
  const g = session.segments[0]!;
  const [a, b] = rightAnswer(g.q);
  const bad = [...LETTERS.slice(0, 5)].find((l) => l !== a && l !== b)!;
  open(`/luyen-nghe/bai/${session.id}`);
  expect(screen.getByText('Choose TWO letters, A–E.')).toBeTruthy();
  click('Bắt đầu nghe');
  press(a!);
  press(bad);
  press('Enter');
  expect(screen.getByText(/Mới đúng một ý/)).toBeTruthy();
  press(b!);
  press('Enter');
  expect(screen.getByText('Đúng rồi, nghe lần hai là ra.')).toBeTruthy();
  expect(readStore().tries[g.id]!.right).toBe(false);
});

it('brings a part that went wrong back on its own sheet, the other answers filled in', () => {
  const [one, two] = [SESSIONS[0]!, SESSIONS[1]!];
  one.segments.forEach((g, i) => record(g.id, i !== 2, '2026-12-30'));
  open(`/luyen-nghe/${DATE}`);
  expect(screen.getByText('Nghe lại đoạn sai')).toBeTruthy();
  const sheet = screen.getByText('Questions 21–25').parentElement!;
  expect(within(sheet).getAllByLabelText('chỗ trống')).toHaveLength(1);
  click('Bắt đầu nghe');
  type(one.segments[2]!, rightAnswer(one.segments[2]!.q));
  click('Đoạn tiếp');
  // the next sheet is read before it is heard
  expect(screen.getByText('Questions 26–30')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Bắt đầu nghe' })).toBeTruthy();
  expect(two.segments).toHaveLength(5);
});
