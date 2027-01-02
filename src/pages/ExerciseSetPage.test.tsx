import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import set1 from '../../content/exercise-sets/set-1.json';
import set2 from '../../content/exercise-sets/set-2.json';
import ExerciseSetPage from './ExerciseSetPage';

vi.mock('@/features/vocabulary/api', () => ({
  useVocabulary: () => ({ data: [{ language: 'en', term: 'Handle' }], isPending: false }),
  useImportWords: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <ExerciseSetPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

it('has 22 questions per set and no grammar part, unique ids and an answer inside the options', () => {
  for (const set of [set1, set2]) {
    expect(set.parts.map((p) => p.id)).toEqual(['vocab', 'cloze', 'reading']);
    expect(set.parts.flatMap((p) => p.items)).toHaveLength(22);
  }
  const items = [set1, set2].flatMap((s) => s.parts.flatMap((p) => p.items));
  expect(new Set(items.map((i) => i.id)).size).toBe(44);
  for (const i of items) expect(i.o[i.a]).toBeTruthy();
});

it('starts with Đề 1 and opens an "Ôn từ" set from its button or its address', async () => {
  const user = userEvent.setup();
  const { unmount } = open('/bai-tap');
  expect(screen.getByRole('button', { name: 'Đề 1', pressed: true })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Ôn từ 1' }));
  expect(screen.getByText('cope with').tagName).toBe('U');
  await user.click(screen.getByRole('button', { name: 'Đề 2' }));
  expect(screen.getByRole('button', { name: 'Đọc hiểu (6)' })).toBeInTheDocument();
  unmount();
  open('/bai-tap?de=on-tu-2');
  expect(screen.getByRole('button', { name: 'Ôn từ 2', pressed: true })).toBeInTheDocument();
});

it('opens the paraphrases of a part once it is done, and knows the words already saved', async () => {
  const user = userEvent.setup();
  open('/bai-tap?de=on-tu-1');
  await user.click(screen.getByRole('button', { name: 'Bảng paraphrase' }));
  expect(screen.getByText(/Làm xong phần nào/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Đồng nghĩa (10)' }));
  for (let i = 0; i < 10; i++) await user.keyboard('1{Enter}');
  await user.click(screen.getAllByRole('button', { name: 'Bảng paraphrase' })[0]!);
  const row = document.querySelector('[data-row="cope with"]')!;
  expect(row).toHaveTextContent('Đã có'); // "handle" is in the notebook
  expect(screen.getByRole('button', { name: 'Lưu "deal with" vào Sổ từ' })).toBeInTheDocument();
  expect(document.querySelectorAll('[data-row]')).toHaveLength(10);
});
