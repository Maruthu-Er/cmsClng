import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeAll } from 'vitest';
import { OccupancyChart } from './OccupancyChart.jsx';
import { DemographicsChart } from './DemographicsChart.jsx';

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('Charts', () => {
  it('renders OccupancyChart empty state and data state', () => {
    const { rerender } = render(<OccupancyChart data={[]} />);
    expect(
      screen.getByText('No occupancy data available for this timeframe.')
    ).toBeInTheDocument();

    rerender(
      <OccupancyChart
        data={[
          { time: '09:00', occupancy: 120 },
          { time: '10:00', occupancy: 240 },
        ]}
      />
    );
    expect(document.querySelector('.recharts-responsive-container')).toBeInTheDocument();
  });

  it('toggles DemographicsChart between Timeline and Breakdown views', () => {
    render(
      <DemographicsChart
        timelineData={[
          { time: '09:00', male: 60, female: 40 },
          { time: '10:00', male: 90, female: 60 },
        ]}
      />
    );

    expect(screen.getByText(/150 \(60%\)/)).toBeInTheDocument();
    expect(screen.getByText(/100 \(40%\)/)).toBeInTheDocument();

    const breakdownTab = screen.getByRole('tab', { name: 'Breakdown' });
    fireEvent.click(breakdownTab);
    expect(breakdownTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('250')).toBeInTheDocument();
    expect(screen.getByText('Total Visitors')).toBeInTheDocument();
  });
});
