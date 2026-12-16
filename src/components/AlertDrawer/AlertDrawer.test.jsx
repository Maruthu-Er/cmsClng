import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AlertDrawer, AlertToast } from './AlertDrawer.jsx';

const SAMPLE_ALERTS = [
  {
    id: '1',
    action: 'entry',
    personName: 'Aarav Patel',
    zoneName: 'North Gate',
    siteName: 'Terminal A',
    severity: 'high',
    timestamp: '2026-12-15T09:30:00Z',
  },
  {
    id: '2',
    action: 'exit',
    personName: 'Maya Lin',
    zoneName: 'Concourse B',
    siteName: 'Terminal A',
    severity: 'low',
    timestamp: '2026-12-15T09:32:00Z',
  },
];

describe('AlertDrawer & AlertToast', () => {
  it('renders alerts, filters by severity/direction, and closes on Escape', () => {
    const onClose = vi.fn();
    render(<AlertDrawer isOpen alerts={SAMPLE_ALERTS} onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: 'Live Alerts' })).toBeInTheDocument();
    expect(screen.getByText('Aarav Patel')).toBeInTheDocument();
    expect(screen.getByText('Maya Lin')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'High Severity' }));
    expect(screen.getByText('Aarav Patel')).toBeInTheDocument();
    expect(screen.queryByText('Maya Lin')).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders AlertToast with mute button and shows unmute pill when muted', () => {
    const onDismiss = vi.fn();
    const onUnmute = vi.fn();
    const { rerender } = render(
      <AlertToast alert={SAMPLE_ALERTS[0]} onDismiss={onDismiss} onUnmute={onUnmute} />
    );

    expect(screen.getByText('Aarav Patel')).toBeInTheDocument();
    expect(screen.getByText('high')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mute alert notifications' }));
    expect(onDismiss).toHaveBeenCalledWith('1');

    rerender(
      <AlertToast alert={null} muted onDismiss={onDismiss} onUnmute={onUnmute} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Unmute alert notifications' }));
    expect(onUnmute).toHaveBeenCalledTimes(1);
  });
});
