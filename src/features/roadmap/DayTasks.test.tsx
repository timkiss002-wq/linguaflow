import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VocabWord } from '@/features/vocabulary/api';
import { dayByDate, wordsOf } from '@/lib/roadmap/plan';
import { setManualDone } from '@/lib/roadmap/progress';
import { fakeNotebook, LEARNT, notebookWord } from '@/test/fakeNotebook';
import { DayTasks } from './DayTasks';
import { useRoadmapContext } from './useRoadmap';

const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
let db: ReturnType<typeof fakeNotebook>;
vi.mock('sonner', () => ({ toast }));
vi.mock('@/features/auth/useAuth', () => ({ useUser: () => ({ id: 'u1' }) }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => db.client }));

const day = dayByDate('2026-12-24')!;
const task = day.tasks.find((t) => t.kind === 'vocab-new')!;
const words = wordsOf(task);

function Day() {
  const ctx = useRoadmapContext();
  return <DayTasks day={day} ctx={ctx} />;
}
const open = (notebook: VocabWord[]) => {
  db = fakeNotebook(notebook);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Day />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: `Xem ${words.length} từ` }));
};
const button = (name: RegExp) => screen.queryByRole('button', { name });

describe('the words of a day', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setManualDone(task.id, true);
  });

  it('takes the words not reviewed yet back out of the notebook, and only those', async () => {
    // one word already reviewed, one from outside the day, one with the same spelling in the Chinese notebook
    const others = [notebookWord('serendipity'), notebookWord(words[3]!.t, { language: 'zh' })];
    open([...words.map((w, i) => notebookWord(i ? w.t : ` ${w.t.toUpperCase()} `, i ? {} : LEARNT)), ...others]);
    await screen.findByText(`Đã ôn 1/${words.length} · trong Sổ từ ${words.length}/${words.length}`);
    expect(button(/Thêm \d+ từ vào Sổ từ/)).toBeNull();

    fireEvent.click(button(new RegExp(`^Rút ${words.length - 1} từ chưa ôn khỏi Sổ từ$`))!);
    await screen.findByText(`Đã ôn 1/${words.length} · trong Sổ từ 1/${words.length}`);
    expect(db.tables.vocabulary).toHaveLength(3);
    expect(db.tables.vocabulary!.map((w) => w.term)).toEqual(expect.arrayContaining(['serendipity', words[3]!.t]));
    expect(toast.success).toHaveBeenLastCalledWith(`Đã rút ${words.length - 1} từ khỏi Sổ từ.`, expect.objectContaining({ description: expect.stringContaining('vẫn nằm ở ngày này') }));
    // nothing left to take out, and the same words can be added again
    expect(button(/^Rút/)).toBeNull();
    expect(button(new RegExp(`^Thêm ${words.length - 1} từ vào Sổ từ$`))).toBeEnabled();
    // the day was ticked, so it is still done
    expect(button(/Bỏ đánh dấu/)).toBeInTheDocument();
  });

  it('keeps words already tried once, and "Hoàn tác" puts the same words back', async () => {
    open(words.map((w, i) => notebookWord(w.t, i === 0 ? { last_reviewed_at: '2026-12-24T03:00:00.000Z' } : i === 1 ? { meaning_vi: 'nghĩa tôi tự sửa' } : {})));
    const before = db.tables.vocabulary!.map((w) => [w.id, w.meaning_vi]).sort();
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^Rút ${words.length - 1} từ`) }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(db.tables.vocabulary).toHaveLength(1);
    act(() => toast.success.mock.calls[0]![1].action.onClick());
    await screen.findByText(`Đã ôn 0/${words.length} · trong Sổ từ ${words.length}/${words.length}`);
    expect(db.tables.vocabulary!.map((w) => [w.id, w.meaning_vi]).sort()).toEqual(before);
  });

  it('offers nothing to take out when the words are not in the notebook', async () => {
    open([notebookWord('serendipity')]);
    await screen.findByText(`Đã ôn 0/${words.length} · trong Sổ từ 0/${words.length}`);
    expect(button(/^Rút/)).toBeNull();
  });
});
