import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import { dayByDate } from '@/lib/roadmap/plan';
import { fakeNotebook } from '@/test/fakeNotebook';
import TodayPage from './TodayPage';

let db: ReturnType<typeof fakeNotebook>;
vi.mock('@/features/auth/useAuth', () => ({ useUser: () => ({ id: 'u1' }) }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => db.client }));
vi.mock('@/features/profile/api', () => ({ useProfile: () => ({ data: { id: 'u1', display_name: 'Dũng', settings: DEFAULT_SETTINGS } }) }));
vi.mock('@/features/dashboard/api', () => ({ useDashboardSummary: () => ({ data: { streak: 4 } }) }));
vi.mock('@/features/review/goal', () => ({ useDailyGoal: () => ({ learned: 3, goal: 10, done: false, available: 20 }) }));

const at = (iso: string) => vi.setSystemTime(new Date(iso));
const open = () => {
  db = fakeNotebook([]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <TodayPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};
const receipt = () => within(screen.getByTestId('cafe-receipt'));
const question = () => screen.getByTestId('cafe-bubble').dataset.q;

describe('the home page', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-05T09:20:00') }));
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('has the plan of the day twice: short on the receipt, with everything there is to do below', () => {
    open();
    const day = dayByDate('2027-01-05')!;
    const below = screen.getAllByRole('list', { name: 'Việc ngày 2027-01-05' }).map((l) => l.textContent).join(' ');
    expect(receipt().getAllByRole('listitem')).toHaveLength(day.tasks.length);
    for (const t of day.tasks) for (const text of [t.title, t.detail]) expect(below).toContain(text);
    expect(receipt().getByText('Còn lại').parentElement).toHaveTextContent(`${day.tasks.reduce((n, t) => n + t.minutes, 0)} phút`);
    expect(below).toContain('Xem 15 từ');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Chào buổi sáng, Dũng');
  });

  it('strikes a task through on the receipt as soon as it is marked as done', () => {
    open();
    const line = () => receipt().getByText('Ôn thẻ từ đến hạn').closest('li')!;
    expect(line()).not.toHaveAttribute('data-done');
    fireEvent.click(within(screen.getByText('Ôn các từ đến hạn trong Sổ từ. Hết thẻ đến hạn thì việc này tự xong.').closest('[data-task]')! as HTMLElement).getByRole('button', { name: /Đánh dấu đã xong/ }));
    expect(line()).toHaveAttribute('data-done');
    expect(screen.getByText('Xong 1/5')).toBeVisible();
  });

  it('starts with what is left from the days before, and opens that list from the receipt', () => {
    open();
    const owed = document.querySelector<HTMLDetailsElement>('#viec-con-no')!;
    expect(owed.open).toBe(false);
    expect(receipt().getByTestId('next-task')).toHaveTextContent('Làm việc còn nợ');
    fireEvent.click(receipt().getByText(/^Còn nợ \d+ việc từ hôm trước$/));
    expect(owed.open).toBe(true);
    expect(within(owed).getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('left open overnight, has the question and the plan of the new day in the morning', () => {
    open();
    const first = question();
    at('2027-01-05T23:50:00');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(question()).toBe(first);
    at('2027-01-06T07:00:00');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(question()).not.toBe(first);
    expect(receipt().getByText('Dạng từ')).toBeVisible();
  });

  it('keeps the goal of new words and the way to the target band', () => {
    open();
    expect(screen.getByTestId('daily-goal-reminder')).toHaveTextContent('3/10');
    expect(screen.getByTestId('path-overall')).toHaveTextContent('0%');
    fireEvent.click(screen.getByRole('button', { name: 'Ẩn 2 giờ' }));
    expect(screen.queryByTestId('daily-goal-reminder')).toBeNull();
  });
});
