import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { questionById, SUBJECTS, testQuestions } from '@/lib/csca/content';
import { parseCsca } from '@/lib/csca/progress';
import CscaReviewPage from './CscaReviewPage';
import CscaStagePage from './CscaStagePage';
import CscaTestPage from './CscaTestPage';

vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), error: null }) }));
vi.mock('@/features/hsk/api', () => ({ useSrsMode: () => ({ mode: 'sm2' }) }));

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/zh/csca/on-tu" element={<CscaReviewPage />} />
        <Route path="/zh/csca/:subject/de-thi" element={<CscaTestPage />} />
        <Route path="/zh/csca/:subject/:n" element={<CscaStagePage />} />
      </Routes>
    </MemoryRouter>,
  );
const saved = () => parseCsca(localStorage.getItem('csca:v1'));
const question = () => questionById(screen.getByTestId('csca-question').getAttribute('data-q')!)!;
const chip = (w: string) => document.querySelector<HTMLElement>(`[data-phrase="${w}"]`)!;
const gapOf = (w: string) => document.querySelector<HTMLElement>(`[data-row="${w}"] [data-gap]`)!;

beforeEach(() => localStorage.clear());

describe('Luyện thi CSCA', () => {
  it('ten words, then the sheet: a wrong gap has to be filled again, and the words go into the CSCA notebook only', async () => {
    const user = userEvent.setup();
    open('/zh/csca/tieng-trung/1');
    const words = SUBJECTS[0]!.stages[0]!.parts[0]!.words!.map((w) => w.hz);
    for (const w of words) expect(screen.getByText(w, { selector: 'b' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Làm bài/ }));
    const put = async (w: string, at: string) => {
      await user.click(chip(w));
      await user.click(gapOf(at));
    };
    // the first two swapped
    await put(words[0]!, words[1]!);
    await put(words[1]!, words[0]!);
    for (const w of words.slice(2)) await put(w, w);
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    expect(screen.getByText(/Lần đầu đúng 8\/10/)).toBeInTheDocument();
    await put(words[0]!, words[0]!);
    await put(words[1]!, words[1]!);
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    await user.click(screen.getByRole('button', { name: 'Xong' }));
    expect(screen.getByTestId('csca-done')).toHaveTextContent('8/10');
    expect(Object.keys(saved().cards)).toHaveLength(10);
    expect(saved().parts['zh:1:w1']).toMatchObject({ score: 8, total: 10 });
    expect(Object.keys(localStorage)).toEqual(['csca:v1']);
  });

  it('a missed question is explained, asked again at the end and kept for review', async () => {
    const user = userEvent.setup();
    open('/zh/csca/toan/1?phan=q');
    const missed = question();
    await user.keyboard(String(((missed.a + 1) % 4) + 1));
    expect(screen.getByRole('status')).toHaveTextContent(`Đáp án ${'ABCD'[missed.a]}`);
    await user.keyboard('{Enter}');
    for (let i = 0; i < 8; i++) {
      await user.keyboard(String(question().a + 1));
      await user.keyboard('{Enter}');
    }
    expect(screen.getByTestId('csca-done')).toHaveTextContent('7/8');
    expect(saved().fixes[missed.id]?.open).toBe(true);
  });

  it('the test marks nothing until it is handed in, and a page closed by accident keeps the answers', async () => {
    const user = userEvent.setup();
    const first = open('/zh/csca/tieng-trung/de-thi');
    await user.click(screen.getByRole('button', { name: /Bắt đầu/ }));
    const q = question();
    await user.keyboard(String(q.a + 1));
    expect(screen.queryByRole('status')).toBeNull();
    first.unmount();
    open('/zh/csca/tieng-trung/de-thi');
    expect(question().id).not.toBe(q.id);
    await user.click(screen.getByRole('button', { name: /Nộp bài/ }));
    await user.click(screen.getByRole('button', { name: /Nộp bài/ }));
    const total = testQuestions(SUBJECTS[0]!).length;
    expect(screen.getByTestId('csca-result')).toHaveTextContent(`1/${total}`);
    expect(saved().parts['zh:test']).toMatchObject({ score: 1, total });
  });

  it('reviews a due word in three steps, the pinyin only after the answer', async () => {
    const user = userEvent.setup();
    const past = '2020-01-01T00:00:00.000Z';
    localStorage.setItem('csca:v1', JSON.stringify({ cards: { 'zh:选项': { word_id: 'zh:选项', status: 'learning', interval_days: 1, ease_factor: 2.5, repetitions: 1, lapses: 0, due_at: past, learned_on: '2020-01-01', source: 'learn', last_reviewed_at: past, at: past } } }));
    open('/zh/csca/on-tu');
    await user.click(screen.getByRole('button', { name: 'Ôn 1 từ' }));
    const box = () => screen.getByTestId('csca-review');
    expect(box()).toHaveAttribute('data-kind', 'meaning');
    expect(box()).not.toHaveTextContent('xuǎnxiàng');
    await user.click(screen.getByRole('button', { name: /phương án lựa chọn/ }));
    expect(box()).toHaveTextContent('xuǎnxiàng');
    await user.keyboard('{Enter}');
    expect(box()).toHaveAttribute('data-kind', 'gap');
    await user.click(screen.getByRole('button', { name: /选项/ }));
    await user.keyboard('{Enter}');
    await user.type(screen.getByLabelText('Chữ Hán'), '选项{Enter}');
    await user.keyboard('{Enter}');
    expect(Date.parse(saved().cards['zh:选项']!.due_at)).toBeGreaterThan(Date.now());
  });
});
