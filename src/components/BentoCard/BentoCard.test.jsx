import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { BentoCard } from './BentoCard.jsx';

describe('BentoCard', () => {
  it('renders title, subtitle, action, and children with stagger class', () => {
    render(
      <BentoCard
        title="Live Occupancy"
        subtitle="Real-time venue count"
        action={<button type="button">Refresh</button>}
        stagger={2}
      >
        <p>Card body</p>
      </BentoCard>
    );

    expect(screen.getByText('Live Occupancy')).toBeInTheDocument();
    expect(screen.getByText('Real-time venue count')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
    expect(screen.getByText('Card body')).toBeInTheDocument();

    const card = screen.getByText('Card body').closest('.bento-card');
    expect(card).toHaveClass('bento-card', 'stagger-2');
  });
});
