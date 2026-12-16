import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext.jsx';
import { SiteProvider, useSite } from './SiteContext.jsx';
import { SocketProvider, useSocket } from './SocketContext.jsx';
import { useCountUp } from '../hooks/useCountUp.js';
import { clearToken, setToken } from '../api/client.js';

const mockSocketHandlers = {};
const mockSocket = {
  on: vi.fn((event, handler) => {
    mockSocketHandlers[event] = handler;
  }),
  off: vi.fn((event) => {
    delete mockSocketHandlers[event];
  }),
  disconnect: vi.fn(),
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}));

function createJwt(payload) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

function TestConsumer() {
  const { isAuthenticated, user, logout } = useAuth();
  const { sites, selectedSiteId, setSelectedSiteId, selectedSite, loadingSites } =
    useSite();
  const {
    connected,
    liveOccupancy,
    zoneOccupancy,
    genderCount,
    alerts,
    unreadCount,
    markAllRead,
  } = useSocket();
  const animatedCount = useCountUp(liveOccupancy ?? 0, { duration: 0 });

  return (
    <div>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="user">{user?.email ?? ''}</span>
      <span data-testid="loading-sites">{String(loadingSites)}</span>
      <span data-testid="sites-count">{sites.length}</span>
      <span data-testid="selected-site">{selectedSite?.name ?? ''}</span>
      <span data-testid="selected-site-id">{selectedSiteId ?? ''}</span>
      <span data-testid="connected">{String(connected)}</span>
      <span data-testid="occupancy">{String(liveOccupancy)}</span>
      <span data-testid="animated">{String(animatedCount)}</span>
      <span data-testid="zone-z1">{String(zoneOccupancy.z1 ?? '')}</span>
      <span data-testid="gender">{`${genderCount.male}/${genderCount.female}`}</span>
      <span data-testid="alerts-count">{alerts.length}</span>
      <span data-testid="unread-count">{unreadCount}</span>
      <button type="button" onClick={markAllRead}>
        Mark Read
      </button>
      <button type="button" onClick={() => setSelectedSiteId('s2')}>
        Select S2
      </button>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}

describe('Auth, Site, Socket contexts and useCountUp', () => {
  beforeEach(() => {
    clearToken();
    sessionStorage.clear();
    vi.restoreAllMocks();
    Object.keys(mockSocketHandlers).forEach((k) => delete mockSocketHandlers[k]);
  });

  it('loads sites when authenticated, tracks socket events per site, and clears on logout', async () => {
    const token = createJwt({
      sub: 'u1',
      email: 'ops@kloudspot.com',
      name: 'Ops',
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    setToken(token);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          { siteId: 's1', name: 'Dubai Mall', zones: [] },
          { siteId: 's2', name: 'SFO', zones: [] },
        ]),
        { status: 200 }
      )
    );

    render(
      <AuthProvider>
        <SiteProvider>
          <SocketProvider>
            <TestConsumer />
          </SocketProvider>
        </SiteProvider>
      </AuthProvider>
    );

    expect(screen.getByTestId('auth')).toHaveTextContent('true');
    expect(screen.getByTestId('user')).toHaveTextContent('ops@kloudspot.com');

    await waitFor(() => {
      expect(screen.getByTestId('sites-count')).toHaveTextContent('2');
    });
    expect(screen.getByTestId('selected-site')).toHaveTextContent('Dubai Mall');

    act(() => {
      mockSocketHandlers.connect?.();
      mockSocketHandlers.live_occupancy?.({
        ts: 1,
        siteId: 's1',
        siteOccupancy: 42,
        zoneId: 'z1',
        zoneOccupancy: 12,
        genderCount: { male: 22, female: 20 },
      });
      mockSocketHandlers.alert?.({
        eventId: 'e1',
        siteId: 's1',
        direction: 'entry',
        severity: 'high',
        personName: 'Alice',
      });
      // Duplicate eventId via sim:event should be ignored
      mockSocketHandlers['sim:event']?.({
        eventId: 'e1',
        siteId: 's1',
        type: 'entry',
        severity: 'high',
        personName: 'Alice',
      });
      // Event for another site should not appear in s1 alerts
      mockSocketHandlers.alert?.({
        eventId: 'e2',
        siteId: 's2',
        direction: 'exit',
        severity: 'low',
        personName: 'Bob',
      });
    });

    expect(screen.getByTestId('connected')).toHaveTextContent('true');
    expect(screen.getByTestId('occupancy')).toHaveTextContent('42');
    expect(screen.getByTestId('animated')).toHaveTextContent('42');
    expect(screen.getByTestId('zone-z1')).toHaveTextContent('12');
    expect(screen.getByTestId('gender')).toHaveTextContent('22/20');
    expect(screen.getByTestId('alerts-count')).toHaveTextContent('1');
    expect(screen.getByTestId('unread-count')).toHaveTextContent('1');

    act(() => {
      screen.getByText('Mark Read').click();
    });
    expect(screen.getByTestId('unread-count')).toHaveTextContent('0');

    act(() => {
      screen.getByText('Select S2').click();
    });
    expect(screen.getByTestId('selected-site')).toHaveTextContent('SFO');
    expect(screen.getByTestId('alerts-count')).toHaveTextContent('1');
    expect(screen.getByTestId('unread-count')).toHaveTextContent('1');

    act(() => {
      screen.getByText('Logout').click();
    });
    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(screen.getByTestId('sites-count')).toHaveTextContent('0');
  });
});
