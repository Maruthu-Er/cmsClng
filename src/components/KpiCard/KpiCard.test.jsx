import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Users } from 'lucide-react';
import { KpiCard } from './KpiCard.jsx';

describe('KpiCard', () => {
  it('renders default variant with formatted metric and positive emerald trend pill', () => {
    render(
      <KpiCard
        title="Today's Footfall"
        value={12450}
        delta={8}
        deltaLabel="vs yesterday"
        icon={Users}
      />
    );

    expect(screen.getByText("Today's Footfall")).toBeInTheDocument();
    expect(screen.getByText('12,450')).toBeInTheDocument();
    expect(screen.getByText('+8%')).toBeInTheDocument();
    expect(screen.getByText('vs yesterday')).toBeInTheDocument();
    const pill = screen.getByText('+8%').closest('.trend-pill');
    expect(pill).toHaveClass('trend-pill--emerald');
  });

  it('renders coral variant and negative rose trend pill', () => {
    const { container } = render(
      <KpiCard
        title="Avg Dwell Time"
        value={42}
        unit="min"
        delta={-5}
        variant="coral"
        icon={Users}
      />
    );

    expect(container.querySelector('.kpi-card--coral')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('min')).toBeInTheDocument();
    expect(screen.getByText('-5%')).toBeInTheDocument();
  });
});
