import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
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

  it('takes every word of the day out of the notebook, typed and reviewed ones too, and nothing else', async () => {
    const others = [notebookWord('serendipity'), notebookWord(words[3]!.t, { language: 'zh' })];
    const typed = { last_typed_at: '2026-12-24T03:00:00.000Z', typing_level: 2, status: 'learning' } as const;
    open([...words.map((w, i) => notebookWord(i ? w.t : ` ${w.t.toUpperCase()} `, i ? typed : LEARNT)), ...others]);
    await screen.findByText(`Đã ôn 1/${words.length} · trong Sổ từ ${words.length}/${words.length}`);
    const before = db.tables.vocabulary!.map((w) => [w.id, w.typing_level, w.repetitions]).sort();

    fireEvent.click(button(new RegExp(`^Rút ${words.length} từ khỏi Sổ từ$`))!);
    await screen.findByText(`Đã ôn 0/${words.length} · trong Sổ từ 0/${words.length}`);
    expect(db.tables.vocabulary!.map((w) => w.id).sort()).toEqual(others.map((w) => w.id).sort());
    expect(button(/^Rút/)).toBeNull();
    expect(button(new RegExp(`^Thêm ${words.length} từ vào Sổ từ$`))).toBeEnabled();

    act(() => toast.success.mock.calls[0]![1].action.onClick());
    await screen.findByText(`Đã ôn 1/${words.length} · trong Sổ từ ${words.length}/${words.length}`);
    expect(db.tables.vocabulary!.map((w) => [w.id, w.typing_level, w.repetitions]).sort()).toEqual(before);
  });

  it('a day finished by reviewing its words stays finished without them', async () => {
    setManualDone(task.id, false);
    open(words.map((w) => notebookWord(w.t, LEARNT)));
    await screen.findByText(`Đã ôn ${words.length}/${words.length} · trong Sổ từ ${words.length}/${words.length}`);
    fireEvent.click(button(/^Rút/)!);
    await screen.findByText(`Đã ôn 0/${words.length} · trong Sổ từ 0/${words.length}`);
    expect(button(/Bỏ đánh dấu/)).toBeInTheDocument();
  });

  it('leaves an unfinished day unfinished', async () => {
    setManualDone(task.id, false);
    open(words.map((w) => notebookWord(w.t)));
    fireEvent.click(await screen.findByRole('button', { name: /^Rút/ }));
    await screen.findByText(`Đã ôn 0/${words.length} · trong Sổ từ 0/${words.length}`);
    expect(button(/Bỏ đánh dấu/)).toBeNull();
  });

  it('offers nothing to take out when the words are not in the notebook', async () => {
    open([notebookWord('serendipity')]);
    await screen.findByText(`Đã ôn 0/${words.length} · trong Sổ từ 0/${words.length}`);
    expect(button(/^Rút/)).toBeNull();
  });
});
