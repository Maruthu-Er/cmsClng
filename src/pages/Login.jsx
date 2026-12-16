import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, Eye, EyeOff, Sun, Moon, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import './Login.css';

const DEMO_ACCOUNTS = [
  { label: 'Operations Demo', email: 'test@test.com', password: '1234567890' },
  { label: 'Analyst Demo', email: 'dummy@example.com', password: '1234567890' },
];

export function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/overview', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleQuickFill = (account) => {
    setEmail(account.email);
    setPw(account.password);
    setErr('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!email.trim() || !pw) {
      setErr('Enter your email and password.');
      return;
    }

    setBusy(true);
    try {
      await login({ email: email.trim(), password: pw });
      navigate('/overview', { replace: true });
    } catch (x) {
      setErr(x?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <button
        type="button"
        className="login-theme"
        onClick={toggleTheme}
        aria-label={
          theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
        }
        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="login-art" aria-hidden="true">
        <span className="orb o1" />
        <span className="orb o2" />

        <div className="logo">
          <span className="logo-mark">
            <Activity size={18} strokeWidth={2.4} />
          </span>
          <span className="logo-text">Kloudspot</span>
        </div>

        <div className="art-copy">
          <h2>
            See every visitor.
            <br />
            Before it gets crowded.
          </h2>
          <p>
            Live occupancy, dwell time and demographics for every venue, in one
            calm view.
          </p>
        </div>

        <div className="art-card">
          <small>Live occupancy</small>
          <b>148</b>
          <svg viewBox="0 0 200 50" preserveAspectRatio="none">
            <path
              d="M0 40 C30 10 50 45 80 25 S130 5 160 22 S190 30 200 12"
              fill="none"
              stroke="#ff5a36"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      <motion.form
        className="login-card"
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="login-card-head">
          <h1>Welcome to the Crowd Management System</h1>
          <p className="muted">Sign in to your tenant workspace.</p>
        </div>

        <label htmlFor="login-email">
          Email / login ID
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (err) setErr('');
            }}
            placeholder="you@company.com"
            aria-invalid={!!err}
            disabled={busy}
            required
          />
        </label>

        <label htmlFor="login-password">
          Password
          <span className="pw">
            <input
              id="login-password"
              name="password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={pw}
              onChange={(e) => {
                setPw(e.target.value);
                if (err) setErr('');
              }}
              placeholder="••••••••••"
              aria-invalid={!!err}
              disabled={busy}
              required
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              disabled={busy}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>

        {err && (
          <p className="form-err" role="alert">
            {err}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? <span className="spin" aria-label="Signing in" /> : 'Sign in'}
        </button>

        {/* <div className="login-demo">
          <div className="login-demo-head">
            <Sparkles size={13} aria-hidden="true" />
            <span>Quick-fill demo accounts</span>
          </div>
          <div className="login-demo-pills">
            {DEMO_ACCOUNTS.map((account) => {
              const active = email === account.email && pw === account.password;
              return (
                <button
                  key={account.email}
                  type="button"
                  className={`login-demo-pill ${active ? 'active' : ''}`}
                  onClick={() => handleQuickFill(account)}
                  disabled={busy}
                >
                  <span className="login-demo-email">{account.email}</span>
                  <span className="login-demo-role">{account.label}</span>
                </button>
              );
            })}
          </div>
        </div> */}
      </motion.form>
    </div>
  );
}

export default Login;
