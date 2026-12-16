import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { Overview } from './Overview.jsx';
import * as analyticsApi from '../api/analytics.js';

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => (
      <div style={{ width: 500, height: 260 }}>{children}</div>
    ),
  };
});

let mockAuthState = {
  isAuthenticated: true,
  user: { name: 'Alex Morgan', email: 'alex@kloudspot.com' },
};

let mockSiteState = {
  sites: [
    {
      siteId: 'site-1',
      name: 'Dubai Mall',
      city: 'Dubai',
      country: 'UAE',
      timezone: 'Asia/Dubai',
      zones: [
        { zoneId: 'z-1', name: 'Atrium Zone', securityLevel: 'high' },
        { zoneId: 'z-2', name: 'Food Court', securityLevel: 'low' },
      ],
    },
  ],
  selectedSiteId: 'site-1',
  setSelectedSiteId: vi.fn(),
  selectedSite: {
    siteId: 'site-1',
    name: 'Dubai Mall',
    city: 'Dubai',
    country: 'UAE',
    timezone: 'Asia/Dubai',
    zones: [
      { zoneId: 'z-1', name: 'Atrium Zone', securityLevel: 'high' },
      { zoneId: 'z-2', name: 'Food Court', securityLevel: 'low' },
    ],
  },
  loadingSites: false,
};

let mockSocketState = {
  connected: true,
  liveOccupancy: 142,
  zoneOccupancy: { 'z-1': 84, 'z-2': 58 },
  genderCount: { male: 80, female: 62 },
  alerts: [
    {
      eventId: 'evt-1',
      direction: 'entry',
      personName: 'Jane Doe',
      zoneName: 'Atrium Zone',
      severity: 'high',
      ts: Date.now(),
    },
  ],
};

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('../context/SiteContext.jsx', () => ({
  useSite: () => mockSiteState,
}));

vi.mock('../context/SocketContext.jsx', () => ({
  useSocket: () => mockSocketState,
}));

describe('Overview & ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      isAuthenticated: true,
      user: { name: 'Alex Morgan', email: 'alex@kloudspot.com' },
    };
    mockSocketState = {
      ...mockSocketState,
      connected: true,
    };

    vi.spyOn(analyticsApi, 'getFootfall').mockImplementation(({ fromUtc }) => {
      const { today } = analyticsApi.getTodayAndYesterdayRanges();
      if (fromUtc >= today.fromUtc - 1000) {
        return Promise.resolve({ footfall: 720 });
      }
      return Promise.resolve({ footfall: 600 });
    });

    vi.spyOn(analyticsApi, 'getDwell').mockResolvedValue({
      avgDwellMinutes: 24.5,
      dwellRecords: 120,
    });

    vi.spyOn(analyticsApi, 'getOccupancy').mockResolvedValue({
      buckets: [{ utc: Date.now(), local: '15/12/2026 10:00:00', avg: 120 }],
    });

    vi.spyOn(analyticsApi, 'getDemographics').mockResolvedValue({
      buckets: [
        { utc: Date.now(), local: '15/12/2026 10:00:00', male: 50, female: 40 },
      ],
    });

    vi.spyOn(analyticsApi, 'getEntryExit').mockResolvedValue({
      records: [
        {
          personId: 'p-1',
          personName: 'Samir Patel',
          gender: 'male',
          zoneName: 'Atrium Zone',
          entryLocal: '15/12/2026 10:15:00',
          exitLocal: null,
          dwellMinutes: null,
        },
      ],
    });
  });

  it('redirects unauthenticated users to /login via ProtectedRoute', () => {
    mockAuthState = { isAuthenticated: false, user: null };

    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <Routes>
            <Route path="/login" element={<div>Login Gate</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Overview />} />
            </Route>
          </Routes>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Gate')).toBeInTheDocument();
  });

  it('renders greeting, site selector, live status, KPIs, entries, and alerts', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <Overview />
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Alex Morgan/i)).toBeInTheDocument();
    expect(screen.getByText(/Monitoring Dubai Mall/i)).toBeInTheDocument();
    expect(screen.getByText('Live')).toBeInTheDocument();

    await waitFor(() => {
      expect(analyticsApi.getFootfall).toHaveBeenCalledTimes(2);
      expect(analyticsApi.getDwell).toHaveBeenCalledTimes(2);
      expect(analyticsApi.getOccupancy).toHaveBeenCalledTimes(1);
      expect(analyticsApi.getDemographics).toHaveBeenCalledTimes(1);
      expect(analyticsApi.getEntryExit).toHaveBeenCalledWith(
        expect.objectContaining({ siteId: 'site-1', pageSize: 5, pageNumber: 1 })
      );
    });

    expect(screen.getByText("Today's Footfall")).toBeInTheDocument();
    expect(screen.getByText('720')).toBeInTheDocument();
    expect(screen.getByText('+20%')).toBeInTheDocument();
    expect(screen.getByText('Avg Dwell Time')).toBeInTheDocument();
    expect(screen.getByText('Active Zones')).toBeInTheDocument();
    expect(screen.getByText('Male / Female Ratio')).toBeInTheDocument();
    expect(screen.getByText('Samir Patel')).toBeInTheDocument();
    expect(screen.getByText('Still Inside')).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });
});
