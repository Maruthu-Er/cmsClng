import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { CapacityBar } from './CapacityBar.jsx';

describe('CapacityBar', () => {
  it('renders progressbar with accessible attributes and threshold states', () => {
    const { rerender } = render(
      <CapacityBar current={450} capacity={1000} label="Main Hall" />
    );

    const bar = screen.getByRole('progressbar', { name: 'Main Hall' });
    expect(bar).toHaveAttribute('aria-valuenow', '450');
    expect(bar).toHaveAttribute('aria-valuemax', '1000');
    expect(screen.getByText('45%')).toBeInTheDocument();
    expect(screen.getByText('Optimal')).toBeInTheDocument();

    rerender(<CapacityBar current={950} capacity={1000} label="Main Hall" />);
    expect(screen.getByText('95%')).toBeInTheDocument();
    expect(screen.getByText('Near Capacity')).toBeInTheDocument();
  });
});
