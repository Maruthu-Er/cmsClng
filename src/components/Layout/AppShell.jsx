import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Bell,
  Sun,
  Moon,
  LogOut,
  Users,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import './AppShell.css';

const DEFAULT_NAV_ITEMS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/entries', label: 'Crowd Entries', end: false },
];

function getInitials(user) {
  const source = user?.name || user?.email || 'KS';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppShell({
  children,
  navItems = DEFAULT_NAV_ITEMS,
  alertCount = 0,
  onAlertClick,
  user = { name: 'Operations', email: 'test@test.com' },
  onLogout,
  siteSelector = null,
  connected = null,
}) {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const initials = getInitials(user);

  return (
    <div className="appshell">
      {/* Top Separate Floating Pill Groups */}
      <header className="appshell-topbar">
        <div className="appshell-topbar-left">
          <div className="appshell-brand-group">
            <NavLink to="/" className="appshell-brand" aria-label="Kloudspot Home">
              <span className="appshell-brand-mark" aria-hidden="true">
                <Users size={17} strokeWidth={2.2} />
              </span>
              <span className="appshell-brand-name">Kloudspot</span>
            </NavLink>
          </div>

          <nav className="appshell-pill-nav" aria-label="Primary Navigation">
            {navItems.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => {
                  const active =
                    isActive || (to === '/' && pathname === '/overview');
                  return `appshell-pill-link ${active ? 'appshell-pill-link--active' : ''}`;
                }}
              >
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="appshell-actions">
          {siteSelector && <div className="appshell-site-slot">{siteSelector}</div>}

          <button
            type="button"
            className="appshell-icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {typeof connected === 'boolean' && (
            <span
              className={`appshell-live-chip ${
                connected ? 'appshell-live-chip--on' : 'appshell-live-chip--wait'
              }`}
              title={connected ? 'WebSocket Live' : 'Connecting WebSocket'}
            >
              <span
                className={`appshell-live-dot ${connected ? 'animate-pulse-dot' : ''}`}
                aria-hidden="true"
              />
              <span>{connected ? 'Live' : 'Syncing'}</span>
            </span>
          )}

          <button
            type="button"
            className="appshell-icon-btn appshell-bell-btn"
            onClick={onAlertClick}
            aria-label={alertCount > 0 ? `Alerts (${alertCount} unread)` : 'Alerts'}
            title="Live Alerts"
          >
            <Bell size={17} />
            {alertCount > 0 && (
              <span className="appshell-badge" aria-hidden="true">
                {alertCount}
              </span>
            )}
          </button>

          <div className="appshell-profile" ref={menuRef}>
            <button
              type="button"
              className="appshell-profile-trigger"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="User profile menu"
            >
              <span className="appshell-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="appshell-profile-meta">
                <span className="appshell-profile-name">
                  {user?.name || 'Operator'}
                </span>
                {user?.email && (
                  <span className="appshell-profile-sub">{user.email}</span>
                )}
              </span>
            </button>

            {menuOpen && (
              <div className="appshell-profile-menu" role="menu">
                <div className="appshell-profile-info">
                  <span className="appshell-profile-title">
                    {user?.name || 'Operator'}
                  </span>
                  {user?.email && (
                    <span className="appshell-profile-email">{user.email}</span>
                  )}
                </div>
                <div className="appshell-menu-divider" />
                <button
                  type="button"
                  className="appshell-menu-item"
                  role="menuitem"
                  onClick={() => {
                    toggleTheme();
                    setMenuOpen(false);
                  }}
                >
                  {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                  <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
                </button>
                {onLogout && (
                  <button
                    type="button"
                    className="appshell-menu-item appshell-menu-item--danger"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Full-Width Main Content Canvas */}
      <main className="appshell-main">
        <div className="appshell-content">{children ?? <Outlet />}</div>
      </main>
    </div>
  );
}

export default AppShell;
