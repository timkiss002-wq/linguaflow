import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { empty, nextCard, STRUCTURES } from '@/lib/gapfill';
import { ResultBoard } from './ResultBoard';

describe('ResultBoard', () => {
  it('groups answered sentences by topic and filters by first-check result', () => {
    const [a, b] = STRUCTURES[0]!.items;
    const store = { ...empty(), cards: { [a!.id]: nextCard(undefined, true, '2026-12-08'), [b!.id]: nextCard(undefined, false, '2026-12-08') } };
    render(<ResultBoard store={store} />);
    expect(screen.getByText(STRUCTURES[0]!.name)).toBeInTheDocument();
    expect(screen.getByText(a!.vi)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Còn sai (1)' }));
    expect(screen.queryByText(a!.vi)).not.toBeInTheDocument();
    expect(screen.getByText(b!.vi)).toBeInTheDocument();
  });
});
