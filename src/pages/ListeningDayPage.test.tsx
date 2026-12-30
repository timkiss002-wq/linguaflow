import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { answerText, listeningDone, openDay, readStore, segmentsOf } from '@/lib/listening';
vi.mock('@/features/profile/api', () => ({ useProfile: () => ({ data: undefined }) }));
import ListeningDayPage from './ListeningDayPage';

const DATE = '2026-12-31';
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${DATE}T09:00:00`));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue(undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

it('hides the words until the answer, gives a second try, and keeps the first answer', () => {
  render(
    <MemoryRouter initialEntries={[`/luyen-nghe/${DATE}`]}>
      <Routes>
        <Route path="/luyen-nghe/:date" element={<ListeningDayPage />} />
      </Routes>
    </MemoryRouter>,
  );
  const segments = segmentsOf(openDay(DATE));
  click('Bắt đầu nghe');
  segments.forEach((s, i) => {
    expect(screen.queryByText(s.lines[0]!.text)).toBeNull();
    const answer = (x: string) => {
      if (s.q.kind === 'gap') {
        fireEvent.change(screen.getByLabelText('Từ còn thiếu'), { target: { value: x } });
        click('Trả lời');
      } else fireEvent.click(screen.getByRole('button', { name: new RegExp(`${x}$`) }));
    };
    if (i === 0) {
      answer(s.q.kind === 'gap' ? 'music' : s.q.options.find((_, n) => s.q.kind === 'choice' && n !== s.q.right)!);
      expect(screen.getByText(/Chưa đúng/)).toBeTruthy();
    }
    answer(answerText(s.q));
    expect(screen.getByRole('list', { name: /Lời thoại/ }).textContent).toContain(s.lines[0]!.text);
    click(i + 1 < segments.length ? 'Đoạn tiếp' : 'Xem kết quả');
  });
  expect(screen.getByTestId('listening-result').textContent).toContain('4/5');
  expect(readStore().tries[segments[0]!.id]!.right).toBe(false);
  expect(listeningDone(DATE, DATE)).toBe(true);
});
