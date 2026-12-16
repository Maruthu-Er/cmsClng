import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../context/ThemeContext.jsx';
import AppShell from './AppShell.jsx';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <ThemeProvider>{ui}</ThemeProvider>
    </MemoryRouter>
  );
}

describe('AppShell & ThemeContext', () => {
  it('renders brand, navigation links, alert bell, and children', () => {
    const onAlertClick = vi.fn();
    renderWithProviders(
      <AppShell alertCount={3} onAlertClick={onAlertClick}>
        <div>Dashboard Content</div>
      </AppShell>
    );

    expect(screen.getByText('Kloudspot')).toBeInTheDocument();
    expect(screen.getByText('Dashboard Content')).toBeInTheDocument();
    expect(screen.getAllByText('Overview').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Crowd Entries').length).toBeGreaterThan(0);

    const alertButton = screen.getByRole('button', { name: /Alerts \(3 unread\)/i });
    fireEvent.click(alertButton);
    expect(onAlertClick).toHaveBeenCalledTimes(1);
  });

  it('toggles dark and light theme on documentElement', () => {
    renderWithProviders(
      <AppShell>
        <div>Theme Check</div>
      </AppShell>
    );

    const themeButtons = screen.getAllByRole('button', { name: /Switch to dark theme/i });
    fireEvent.click(themeButtons[0]);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const lightButtons = screen.getAllByRole('button', { name: /Switch to light theme/i });
    fireEvent.click(lightButtons[0]);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('opens user profile menu and invokes onLogout', () => {
    const onLogout = vi.fn();
    renderWithProviders(
      <AppShell user={{ name: 'Test User', email: 'test@test.com' }} onLogout={onLogout}>
        <div>Profile Check</div>
      </AppShell>
    );

    fireEvent.click(screen.getByRole('button', { name: /User profile menu/i }));
    expect(screen.getAllByText('test@test.com').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('menuitem', { name: /Sign Out/i }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
