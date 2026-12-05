import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SpeakRunner } from './SpeakRunner';

vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), defaultRate: 1, error: null }) }));

const lines = [
  { role: 'Quan điểm', en: ['I like computers.'], vi: 'Tôi thích máy tính.' },
  { role: 'Kết', en: ['They are useful.'], vi: 'Chúng hữu ích.' },
];
const type = (t: string) => {
  fireEvent.change(screen.getByLabelText('Câu của bạn'), { target: { value: t } });
  fireEvent.click(screen.getByRole('button', { name: /Kiểm tra/ }));
};

describe('SpeakRunner', () => {
  it('counts only the first answer and makes a wrong sentence be typed again before moving on', () => {
    const onFinish = vi.fn();
    render(<SpeakRunner lines={lines} mode="translate" onFinish={onFinish} />);
    type('I love dogs.');
    expect(screen.getByText(/gõ lại câu đúng/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Câu tiếp/ })).toBeNull();
    type('I like computers.');
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp/ }));
    type('They are useful.');
    fireEvent.click(screen.getByRole('button', { name: /Xong/ }));
    expect(onFinish).toHaveBeenCalledWith(1, 2, [0]);
  });

  it('runs from the keyboard: Enter checks, Enter again goes to the next sentence', () => {
    const onFinish = vi.fn();
    render(<SpeakRunner lines={lines} mode="translate" onFinish={onFinish} />);
    const box = () => screen.getByLabelText('Câu của bạn');
    fireEvent.change(box(), { target: { value: 'I like computers.' } });
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(screen.getByText('Chính xác!')).toBeInTheDocument();
    expect(box()).not.toBeDisabled();
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(screen.getByText('Chúng hữu ích.')).toBeInTheDocument();
    expect(document.activeElement).toBe(box());
  });

  it('dictation shows the speed and a listen button, not the Vietnamese, before answering', () => {
    render(<SpeakRunner lines={lines} mode="listen" onFinish={() => undefined} />);
    expect(screen.getByText(/0.7×/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nghe câu' })).toBeInTheDocument();
    expect(screen.queryByText(/Tôi thích máy tính/)).toBeNull();
  });
});
