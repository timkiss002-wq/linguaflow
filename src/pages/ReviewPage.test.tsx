import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { StudyLanguageProvider } from '@/features/study/StudyLanguageProvider';
import type { VocabWord } from '@/features/vocabulary/api';
import ReviewPage from './ReviewPage';

const word = (id: string, language: 'en' | 'zh', term: string, reading: string, meaning_vi: string, context_sentence: string | null) =>
  ({ id, language, term, reading, meaning_vi, context_sentence, examples: [], part_of_speech: null, status: 'new', repetitions: 0, interval_days: 0, ease_factor: 2.5, lapses: 0, last_reviewed_at: null, due_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z' }) as unknown as VocabWord;

const WORDS = [
  word('z1', 'zh', '安全', 'ān quán', 'an toàn', '这里很安全。'),
  word('z2', 'zh', '大概', 'dà gài', 'khoảng', null),
  word('z3', 'zh', '大约', 'dà yuē', 'khoảng', null),
  word('z4', 'zh', '按时', 'àn shí', 'đúng giờ', null),
  word('z5', 'zh', '保护', 'bǎo hù', 'bảo vệ', '我们要保护熊猫。'),
  word('e1', 'en', 'novel', '/ˈnɒvəl/', 'mới lạ', null),
  word('e2', 'en', 'mitigate', '/ˈmɪtɪɡeɪt/', 'giảm nhẹ', null),
  word('e3', 'en', 'scarce', '/skeəs/', 'khan hiếm', null),
  word('e4', 'en', 'vivid', '/ˈvɪvɪd/', 'sống động', null),
];
const saved = vi.hoisted(() => vi.fn());
const READS = vi.hoisted(() => new Map([['安全', { zh: '一个人走不太[安全]，你坐出租车吧。', py: '', vi: 'Đi một mình không an toàn lắm.', ask: '说话的人希望他：', right: '别走路', wrong: ['别坐车', '别回家'], why: 'Bảo đi taxi.' }]]));

vi.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1' }, session: null, loading: false }), useUser: () => ({ id: 'u1' }) }));
vi.mock('@/features/vocabulary/api', async (orig) => ({ ...(await orig<object>()), useVocabulary: () => ({ data: WORDS, isPending: false, isError: false }) }));
vi.mock('@/features/review/api', () => ({ useNewReviewedToday: () => ({ data: new Set(), isError: false }), useRecordReview: () => ({ mutate: saved }) }));
vi.mock('@/features/profile/api', async (orig) => ({ ...(await orig<object>()), useProfile: () => ({ data: undefined }) }));
vi.mock('@/features/hsk/api', async (orig) => ({ ...(await orig<object>()), useHskSettings: () => ({ data: { daily_new: 20, bonus_day: null, bonus: 0 } }), useHskBook: () => ({ data: undefined }), useChoices: () => ({ data: READS, isLoading: false }) }));
vi.mock('@/features/wordforms/api', () => ({ useWordFamilies: () => ({ data: [], isPending: false }), useWordFamilyIndex: () => undefined }));
vi.mock('@/features/dictation/api', () => ({ useStudySession: () => ({ activeSeconds: 0 }) }));
vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), error: null }) }));

const open = (lang: 'en' | 'zh') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <StudyLanguageProvider lang={lang}>
          <ReviewPage />
        </StudyLanguageProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

beforeEach(() => saved.mockClear());

it('is the same page for both languages, each with its own words, goal and steps', () => {
  const zh = open('zh');
  expect(screen.getByRole('heading', { name: 'Ôn tập từ vựng tiếng Trung' })).toBeInTheDocument();
  expect(screen.getByText('Mục tiêu: học 20 từ mới mỗi ngày')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Bắt đầu ôn 5 từ/ })).toBeInTheDocument();
  expect(screen.getByText('Đọc hiểu')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Thêm 15 từ HSK tiếp theo/ })).toBeInTheDocument();
  zh.unmount();
  open('en');
  expect(screen.getByRole('heading', { name: 'Ôn tập từ vựng tiếng Anh' })).toBeInTheDocument();
  expect(screen.getByText('Mục tiêu: học 10 từ mới mỗi ngày')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Bắt đầu ôn 4 từ/ })).toBeInTheDocument();
  expect(screen.getByText('Điền dạng từ')).toBeInTheDocument();
});

it('Chinese: pinyin only after the answer; meaning, then reading, then typing the word; a word with the same meaning is no mistake', async () => {
  const user = userEvent.setup();
  open('zh');
  await user.click(screen.getByRole('button', { name: /Bắt đầu ôn 5 từ/ }));
  const box = () => screen.getByTestId('practice-card');

  // 1. choose the meaning
  for (const w of WORDS.slice(0, 5)) {
    expect(box()).toHaveAttribute('data-step', 'mcq');
    expect(within(box()).getByText(w.term)).toBeInTheDocument();
    expect(box()).not.toHaveTextContent(w.reading!);
    await user.click(within(box()).getByRole('button', { name: new RegExp(`^\\d${w.meaning_vi}$`) }));
    expect(box()).toHaveTextContent(w.reading!);
    expect(within(box()).getByRole('status')).toHaveTextContent('Đúng!');
    await user.click(screen.getByRole('button', { name: /Tiếp/ }));
  }

  // 2. 安全 has a reading question; 保护 has none, so it is typed into its sentence; the others have neither
  expect(box()).toHaveAttribute('data-step', 'gap');
  expect(box()).toHaveTextContent('说话的人希望他：');
  expect(box()).not.toHaveTextContent('an toàn');
  expect(screen.queryByLabelText('Câu trả lời')).not.toBeInTheDocument();
  await user.click(within(box()).getByRole('button', { name: /别走路/ }));
  expect(within(box()).getByRole('status')).toHaveTextContent('Đúng!');
  expect(screen.getAllByRole('button', { name: /Tiếp/ })).toHaveLength(1);
  await user.keyboard('{Enter}'); // one press goes on by one card
  expect(box()).toHaveTextContent('(bảo vệ)');
  await user.type(screen.getByLabelText('Câu trả lời'), '保护{Enter}');
  expect(within(box()).getByRole('status')).toHaveTextContent('Đúng!');
  await user.click(screen.getByRole('button', { name: /Tiếp/ }));

  // 3. type the word from its meaning
  const type = async (text: string) => {
    expect(box()).toHaveAttribute('data-step', 'translate');
    await user.type(screen.getByLabelText('Câu trả lời'), `${text}{Enter}`);
    const said = within(box()).getByRole('status').textContent;
    await user.click(screen.getByRole('button', { name: /Tiếp/ }));
    return said;
  };
  expect(await type('安全')).toContain('Đúng!');
  expect(await type('大约')).toContain('“大约” cũng có nghĩa này, từ đang ôn là 大概');
  expect(await type('大约')).toContain('Đúng!');
  expect(await type('安时')).toContain('Đúng âm nhưng sai chữ');
  expect(await type('保护')).toContain('Đúng!');

  expect(await screen.findByText('Ôn xong 5 từ')).toBeInTheDocument();
  expect(saved.mock.calls.map(([v]) => [v.word.term, v.rating])).toEqual([
    ['安全', 'good'],
    ['大概', 'good'],
    ['大约', 'good'],
    ['按时', 'hard'],
    ['保护', 'good'],
  ]);
});

it('Chinese: Enter that picks characters on the pinyin keyboard does not send the answer', async () => {
  const user = userEvent.setup();
  open('zh');
  await user.click(screen.getByRole('button', { name: /Bắt đầu ôn 5 từ/ }));
  for (const w of WORDS.slice(0, 5)) {
    await user.click(screen.getByRole('button', { name: new RegExp(`^\\d${w.meaning_vi}$`) }));
    await user.click(screen.getByRole('button', { name: /Tiếp/ }));
  }
  await user.click(screen.getByRole('button', { name: /别走路/ }));
  await user.click(screen.getByRole('button', { name: /Tiếp/ }));
  const input = screen.getByLabelText('Câu trả lời');
  await user.type(input, 'an');
  const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true });
  input.dispatchEvent(enter);
  expect(enter.defaultPrevented).toBe(true);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
