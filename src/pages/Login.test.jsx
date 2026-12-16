import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { Login } from './Login.jsx';

const mockLogin = vi.fn();
let mockIsAuthenticated = false;

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    login: mockLogin,
    isAuthenticated: mockIsAuthenticated,
  }),
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <ThemeProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/overview" element={<div>Overview Destination</div>} />
        </Routes>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsAuthenticated = false;
  });

  it('renders branding, inputs, and password visibility toggle', () => {
    renderLogin();

    expect(
      screen.getByRole('heading', {
        name: /Welcome to the Crowd Management System/i,
      })
    ).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/Email \/ login ID/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /Show password/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.change(emailInput, { target: { value: 'test@test.com' } });
    fireEvent.change(passwordInput, { target: { value: '1234567890' } });
    expect(emailInput).toHaveValue('test@test.com');
    expect(passwordInput).toHaveValue('1234567890');
  });

  it('submits credentials and redirects to /overview on success', async () => {
    mockLogin.mockResolvedValueOnce({ token: 'jwt-token' });
    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email \/ login ID/i), {
      target: { value: 'test@test.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: '1234567890' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'test@test.com',
        password: '1234567890',
      });
    });

    expect(await screen.findByText('Overview Destination')).toBeInTheDocument();
  });

  it('shows inline error banner on failed login', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));
    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email \/ login ID/i), {
      target: { value: 'test@test.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: '1234567890' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid credentials');
  });
});
