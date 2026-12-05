import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { ESSAYS, essayItems, partParas } from '@/lib/writing-daily';
import { EssayQuestion, LevelCard } from './parts';

describe('Writing page parts', () => {
  it('shows the question with its data, the level card and the first-letter hint of each sentence', () => {
    localStorage.clear();
    const e = ESSAYS.find((x) => x.id === 'w55-t1-budgets')!;
    render(
      <>
        <LevelCard date="2026-12-07" />
        <EssayQuestion essay={e} />
        <WriteRunner items={essayItems(e, partParas(e, 0), 'full')} mode="translate" heading="t" onFinish={() => undefined} />
      </>,
    );
    expect(screen.getByText(/Cấp 1\/5/)).toBeInTheDocument();
    expect(screen.getByText('1.7')).toBeInTheDocument();
    expect(screen.getByTestId('letters').textContent).toMatch(/^T__ b__ c____ i_________/);
    expect(screen.getByText(/Intro · Paraphrase đề/)).toBeInTheDocument();
  });
});
