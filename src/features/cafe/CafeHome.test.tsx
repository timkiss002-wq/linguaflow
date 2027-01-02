import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAFE_KEY, parseCafe, QUESTIONS, questionById, questionOf, said, type CafeQuestion } from '@/lib/cafe';
import { CafeHome, type CafeHomeProps } from './CafeHome';

const speech = vi.hoisted(() => ({ play: vi.fn(), stop: vi.fn(), playingKey: null, error: null, clip: '', defaultVolume: 100 }));
vi.mock('@/features/audio/useSpeech', () => ({
  useSpeech: (_: string, o: { clip: string }) => {
    speech.clip = o.clip;
    return speech;
  },
}));

const DAY = '2027-01-02';
const open = (props: Partial<CafeHomeProps> = {}) =>
  render(
    <MemoryRouter>
      <CafeHome date={DAY} name="Dũng" streak={3} owed={0} lines={[]} {...props} />
    </MemoryRouter>,
  );
const stored = () => parseCafe(localStorage.getItem(CAFE_KEY));
const shown = (): CafeQuestion => questionById(screen.getByTestId('cafe-bubble').dataset.q)!;
const right = (q: CafeQuestion) => q.o[q.a]!;
const wrong = (q: CafeQuestion) => q.o.filter((o) => o !== right(q));
const option = (o: string) => within(screen.getByRole('group', { name: 'Chọn từ điền vào chỗ trống' })).getByText(o).closest('button')!;
const sheet = () => screen.queryByTestId('cafe-sheet');

describe('the question of the day on the home page', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(`${DAY}T09:20:00`) });
    window.scrollTo = vi.fn() as never;
  });
  afterEach(() => {
    act(() => void vi.runOnlyPendingTimers());
    vi.useRealTimers();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('is there at once, without giving the answer away', () => {
    open();
    const q = shown();
    expect(q.id).toBe(QUESTIONS[0]!.id);
    for (const o of q.o) expect(option(o)).toBeEnabled();
    expect(sheet()).toBeNull();
    expect(screen.queryByText(q.vi!)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Xem nghĩa' }));
    expect(screen.getByText(q.vi!)).toBeVisible();
    expect(localStorage.getItem(CAFE_KEY)).toBeNull();
  });

  it('explains everything at once after a wrong answer', () => {
    open();
    const q = shown();
    fireEvent.click(option(wrong(q)[0]!));
    const s = sheet()!;
    expect(s).toHaveTextContent(`Câu này cần “${right(q)}”.`);
    expect(s).toHaveTextContent(said(q.s));
    expect(s).toHaveTextContent(q.key!);
    expect(s).toHaveTextContent(`Bạn chọn. ${q.no[wrong(q)[0]!]}`);
    expect(s).toHaveTextContent(q.why);
    expect(s).toHaveTextContent(q.no[wrong(q)[1]!]!);
    for (const f of q.forms) expect(s).toHaveTextContent(f);
    expect(s).toHaveTextContent(q.more[0]);
    expect(s.querySelector('details')).toBeNull();
    expect(within(s).getByRole('link', { name: /^Học kỹ/ })).toHaveAttribute('href', `/grammar/${q.topic}`);
    for (const o of q.o) expect(option(o)).toBeDisabled();
    expect(stored().days[DAY]).toMatchObject({ q: q.id, ok: false });
  });

  it('says why after a right answer, and keeps the other options folded away', () => {
    open();
    const q = shown();
    fireEvent.click(option(right(q)));
    const s = sheet()!;
    expect(s).toHaveTextContent('Đúng rồi.');
    expect(s).toHaveTextContent(q.why);
    expect(within(s.querySelector('details')!).getByText(q.no[wrong(q)[0]!]!)).toBeInTheDocument();
    expect(s.querySelector('details')).not.toHaveAttribute('open');
    expect(stored()).toMatchObject({ days: { [DAY]: { q: q.id, ok: true } }, seen: { [q.id]: { ok: true } } });
  });

  it('takes the keys 1, 2 and 3, but not while something is being typed', () => {
    open();
    const q = shown();
    const box = document.body.appendChild(document.createElement('input'));
    fireEvent.keyDown(box, { key: '1' });
    expect(sheet()).toBeNull();
    box.remove();
    fireEvent.keyDown(document.body, { key: String(q.a + 1) });
    expect(sheet()).toHaveTextContent('Đúng rồi.');
  });

  it('gives one more only when asked, said by somebody else, and the card keeps the first of the day', () => {
    open();
    const first = shown();
    expect(screen.queryByRole('button', { name: 'Câu khác' })).toBeNull();
    fireEvent.click(option(wrong(first)[0]!));
    fireEvent.click(screen.getByRole('button', { name: 'Câu khác' }));
    const second = shown();
    expect(second.id).not.toBe(first.id);
    expect(second.who).not.toBe(first.who);
    expect(sheet()).toBeNull();
    expect(screen.getByText('Câu thêm')).toBeVisible();
    fireEvent.click(option(right(second)));
    expect(stored()).toMatchObject({ days: { [DAY]: { q: first.id, ok: false } }, seen: { [first.id]: { ok: false }, [second.id]: { ok: true } } });
    expect(screen.getByRole('img', { name: /^T7: Mia, sai lần đầu/ })).toBeInTheDocument();
  });

  it('is still answered when the page is opened again, with the explanation folded away', () => {
    const { unmount } = open();
    const q = shown();
    fireEvent.click(option(wrong(q)[0]!));
    unmount();
    open();
    expect(shown().id).toBe(q.id);
    expect(option(right(q))).toBeDisabled();
    expect(sheet()!.dataset.how).toBe('before');
    expect(sheet()).not.toHaveTextContent('Đúng rồi.');
    expect(within(sheet()!).getByText('Xem lại giải thích')).toBeVisible();
  });

  it('turns to the answered one when it was answered on another device', () => {
    open();
    const q = shown();
    act(() => {
      localStorage.setItem(CAFE_KEY, JSON.stringify({ days: { [DAY]: { q: q.id, ok: true, at: `${DAY}T01:00:00.000Z` } }, seen: { [q.id]: { ok: true, at: `${DAY}T01:00:00.000Z` } } }));
      window.dispatchEvent(new Event('storage'));
    });
    expect(sheet()!.dataset.how).toBe('before');
    expect(option(right(q))).toBeDisabled();
  });

  it('is another one on the next day', () => {
    const { unmount } = open();
    const q = shown();
    fireEvent.click(option(right(q)));
    unmount();
    open({ date: '2027-01-03' });
    expect(shown().id).not.toBe(q.id);
    expect(shown().id).toBe(questionOf(stored(), '2027-01-03').id);
    expect(sheet()).toBeNull();
  });

  it('reads the sentence in the voice of the one who says it', () => {
    open();
    const q = shown();
    fireEvent.click(option(right(q)));
    fireEvent.click(screen.getByRole('button', { name: /^Nghe Mia nói/ }));
    expect(speech.clip).toBe(q.who);
    expect(speech.play).toHaveBeenCalledWith(q.id, said(q.s), 0.95);
  });
});

describe('the receipt', () => {
  const lines = [
    { id: 'a', label: 'Ôn thẻ từ đến hạn', minutes: 20, done: true, to: '/review' },
    { id: 'b', label: 'Luyện nghe IELTS', minutes: 15, done: false, to: '/luyen-nghe/2027-01-02' },
    { id: 'c', label: 'Câu đục lỗ', minutes: 15, done: false },
  ];
  afterEach(() => localStorage.clear());

  it('lists the tasks of the day, what is left and the next step', () => {
    const onOwed = vi.fn();
    open({ lines, owed: 2, onOwed, next: { label: 'Học tiếp', to: '/luyen-nghe/2027-01-02' } });
    const r = within(screen.getByTestId('cafe-receipt'));
    expect(r.getByRole('heading', { level: 1 })).toHaveTextContent('Dũng');
    expect(r.getAllByRole('listitem').map((l) => l.hasAttribute('data-done'))).toEqual([true, false, false]);
    expect(r.getByRole('link', { name: /^Luyện nghe IELTS/ })).toHaveAttribute('href', '/luyen-nghe/2027-01-02');
    expect(r.queryByRole('link', { name: /^Câu đục lỗ/ })).toBeNull();
    expect(r.getByText('Còn lại').parentElement).toHaveTextContent('30 phút');
    expect(r.getByTestId('next-task')).toHaveAttribute('href', '/luyen-nghe/2027-01-02');
    fireEvent.click(r.getByText('Còn nợ 2 việc từ hôm trước'));
    expect(onOwed).toHaveBeenCalled();
  });

  it('is stamped when everything is done', () => {
    open({ lines: lines.map((l) => ({ ...l, done: true })) });
    const r = within(screen.getByTestId('cafe-receipt'));
    expect(r.getByText('Xong hết').parentElement).toHaveTextContent('50 phút');
    expect(r.getByText('Đã xong')).toBeInTheDocument();
    expect(r.queryByTestId('next-task')).toBeNull();
    expect(r.getByText('Nghỉ ngơi đi, mai gặp lại.')).toBeVisible();
  });

  it('plays the piano only when asked', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
    open({ lines });
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Bật nhạc trong quán' }));
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent.click(await screen.findByRole('button', { name: 'Tắt nhạc' }));
    expect(pause).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Bật nhạc trong quán' })).toBeVisible();
    play.mockRestore();
    pause.mockRestore();
  });

  it('stops everything that moves, and remembers it', () => {
    const { unmount } = open({ lines });
    const scene = () => screen.getByTestId('cafe-scene');
    expect(scene()).not.toHaveAttribute('data-still');
    fireEvent.click(screen.getByRole('button', { name: 'Dừng chuyển động' }));
    expect(scene()).toHaveAttribute('data-still');
    unmount();
    open({ lines });
    expect(scene()).toHaveAttribute('data-still');
    fireEvent.click(screen.getByRole('button', { name: 'Cho quán chuyển động' }));
    expect(scene()).not.toHaveAttribute('data-still');
  });
});
