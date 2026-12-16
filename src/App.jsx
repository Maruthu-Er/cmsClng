import { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SiteProvider, useSite } from './context/SiteContext.jsx';
import { SocketProvider, useSocket } from './context/SocketContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AppShell } from './components/Layout/AppShell.jsx';
import { SiteDropdown } from './components/SiteDropdown/SiteDropdown.jsx';
import { AlertDrawer, AlertToast } from './components/AlertDrawer/AlertDrawer.jsx';
import { Login } from './pages/Login.jsx';
import { Overview } from './pages/Overview.jsx';
import { CrowdEntries } from './pages/CrowdEntries.jsx';

function TopbarSiteSelector() {
  const { sites, selectedSiteId, setSelectedSiteId, loadingSites } = useSite();

  if (!sites.length) return null;

  return (
    <SiteDropdown
      sites={sites}
      selectedSiteId={selectedSiteId}
      onSelect={setSelectedSiteId}
      loading={loadingSites}
      ariaLabel="Topbar site selector"
    />
  );
}

function AuthenticatedShell() {
  const { user, logout } = useAuth();
  const { alerts, unreadCount, markAllRead, clearAlerts, dismissAlert, connected } =
    useSocket();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastAlert, setToastAlert] = useState(null);
  const [toastMuted, setToastMuted] = useState(() => {
    try {
      return sessionStorage.getItem('kloudspot_toast_muted') === 'true';
    } catch {
      return false;
    }
  });
  const lastAlertKeyRef = useRef(null);
  const hideTimerRef = useRef(null);

  useEffect(() => {
    if (!alerts || alerts.length === 0) {
      return undefined;
    }
    const latest = alerts[0];
    const alertKey = latest.eventId || `${latest.ts}-${latest.personName}`;
    if (toastMuted) {
      lastAlertKeyRef.current = alertKey;
      return undefined;
    }

    if (alertKey && alertKey !== lastAlertKeyRef.current) {
      lastAlertKeyRef.current = alertKey;
      setToastAlert(latest);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = setTimeout(() => {
        setToastAlert(null);
      }, 4000);
    }
    return undefined;
  }, [alerts, toastMuted]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const handleDismissToast = () => {
    setToastAlert(null);
    setToastMuted(true);
    try {
      sessionStorage.setItem('kloudspot_toast_muted', 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleToastMute = () => {
    setToastMuted((prev) => {
      const next = !prev;
      if (next) {
        setToastAlert(null);
      }
      try {
        sessionStorage.setItem('kloudspot_toast_muted', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleOpenDrawer = () => {
    setDrawerOpen(true);
    markAllRead();
  };

  return (
    <>
      <AppShell
        user={user}
        onLogout={logout}
        alertCount={unreadCount}
        onAlertClick={handleOpenDrawer}
        siteSelector={<TopbarSiteSelector />}
        connected={connected}
      >
        <Outlet />
      </AppShell>

      <AlertDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        alerts={alerts}
        onClearAll={clearAlerts}
        onDismissAlert={dismissAlert}
        toastMuted={toastMuted}
        onToggleToastMute={handleToggleToastMute}
      />

      <AlertToast
        alert={toastAlert}
        muted={toastMuted}
        onDismiss={handleDismissToast}
        onUnmute={handleToggleToastMute}
        onClick={() => {
          setToastAlert(null);
          handleOpenDrawer();
        }}
      />
    </>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedShell />}>
          <Route path="/" element={<Overview />} />
          <Route path="/overview" element={<Overview />} />
          <Route path="/entries" element={<CrowdEntries />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <SiteProvider>
            <SocketProvider>
              <AppRoutes />
            </SocketProvider>
          </SiteProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
