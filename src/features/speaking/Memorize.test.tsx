import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { unitById } from '@/lib/speaking/memorize';
import { Memorize } from './Memorize';

vi.mock('@/features/audio/useSpeech', () => ({ useSpeech: () => ({ play: vi.fn(), defaultRate: 1, error: null }) }));

describe('Memorize', () => {
  it('goes from the full answer to blanks (peek counted), first letters and the outline, then saves', () => {
    localStorage.clear();
    const unit = unitById('city-danang', 'p2')!;
    const done = vi.fn();
    render(<Memorize unit={unit} onDone={done} />);
    expect(screen.getByTestId('memorize-text').textContent).toContain('I first knew about it through social media');
    fireEvent.click(screen.getByRole('button', { name: /lượt tiếp/ }));
    const blanks = screen.getAllByRole('button', { name: /Chữ bị ẩn/ });
    expect(blanks.length).toBeGreaterThan(10);
    fireEvent.click(blanks[0]!);
    expect(screen.getAllByRole('button', { name: /Chữ bị ẩn/ })).toHaveLength(blanks.length - 1);
    fireEvent.click(screen.getByRole('button', { name: /lượt tiếp/ }));
    fireEvent.click(screen.getByRole('button', { name: /lượt tiếp/ }));
    expect(screen.getByTestId('memorize-text').textContent).toMatch(/I f____ k___/);
    fireEvent.click(screen.getByRole('button', { name: /lượt tiếp/ }));
    expect(screen.getByText(unit.outline[0]!)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(done).toHaveBeenCalled();
    expect(screen.getByText(/Lượt 2: nhìn trộm 1 chữ/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('speaking:memorize:v1')!)['city-danang:p2'].times).toBe(1);
  });
});
