import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CrowdEntries } from './CrowdEntries.jsx';
import * as analyticsApi from '../api/analytics.js';
import { useSite } from '../context/SiteContext.jsx';

vi.mock('../context/SiteContext.jsx', () => ({
  useSite: vi.fn(),
}));

const MOCK_RECORDS = [
  {
    id: 'rec-1',
    personName: 'Aarav Sharma',
    gender: 'Male',
    zoneName: 'North Atrium',
    severity: 'high',
    entryUtc: '2026-12-15T08:00:00Z',
    exitUtc: null,
    dwellMinutes: 45,
  },
  {
    id: 'rec-2',
    personName: 'Maya Lin',
    gender: 'Female',
    zoneName: 'Food Court',
    severity: 'low',
    entryUtc: '2026-12-15T06:00:00Z',
    exitUtc: '2026-12-15T08:15:00Z',
    dwellMinutes: 135,
  },
];

describe('CrowdEntries', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useSite.mockReturnValue({
      selectedSiteId: 'site-1',
      selectedSite: { siteId: 'site-1', name: 'Dubai Mall' },
      loadingSites: false,
    });
  });

  it('shows SkeletonTable while loading and renders visitor rows with Still Inside pill and dwell formatting', async () => {
    let resolveRequest;
    const pendingPromise = new Promise((resolve) => {
      resolveRequest = resolve;
    });
    const spy = vi
      .spyOn(analyticsApi, 'getEntryExit')
      .mockReturnValueOnce(pendingPromise);

    render(<CrowdEntries />);

    expect(screen.getByLabelText('Loading table')).toBeInTheDocument();
    expect(screen.getByText('Dubai Mall')).toBeInTheDocument();

    resolveRequest({
      records: MOCK_RECORDS,
      totalRecords: 24,
      totalPages: 3,
      pageNumber: 1,
      pageSize: 10,
    });

    await waitFor(() => {
      expect(screen.queryByLabelText('Loading table')).not.toBeInTheDocument();
    });

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: 'site-1',
        pageNumber: 1,
        pageSize: 10,
      })
    );

    expect(screen.getByText('24 records')).toBeInTheDocument();

    const table = screen.getByRole('table');
    expect(within(table).getByText('Aarav Sharma')).toBeInTheDocument();
    expect(within(table).getByText('AS')).toBeInTheDocument();
    expect(within(table).getByText('North Atrium')).toBeInTheDocument();
    expect(within(table).getByText('Still Inside')).toBeInTheDocument();
    expect(within(table).getByText('45m')).toBeInTheDocument();

    expect(within(table).getByText('Maya Lin')).toBeInTheDocument();
    expect(within(table).getByText('ML')).toBeInTheDocument();
    expect(within(table).getByText('2h 15m')).toBeInTheDocument();
  });

  it('filters by search query and gender pills', async () => {
    vi.spyOn(analyticsApi, 'getEntryExit').mockResolvedValue({
      records: MOCK_RECORDS,
      totalRecords: 2,
      totalPages: 1,
    });

    render(<CrowdEntries />);

    await waitFor(() => {
      expect(screen.getAllByText('Aarav Sharma').length).toBeGreaterThan(0);
    });

    const searchInput = screen.getByLabelText('Search by visitor name or zone');
    fireEvent.change(searchInput, { target: { value: 'Food Court' } });

    expect(screen.queryByText('Aarav Sharma')).not.toBeInTheDocument();
    expect(screen.getAllByText('Maya Lin').length).toBeGreaterThan(0);

    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Male' }));

    expect(screen.getAllByText('Aarav Sharma').length).toBeGreaterThan(0);
    expect(screen.queryByText('Maya Lin')).not.toBeInTheDocument();
  });

  it('supports date range switching and server-side pagination', async () => {
    const spy = vi.spyOn(analyticsApi, 'getEntryExit').mockResolvedValue({
      records: MOCK_RECORDS,
      totalRecords: 35,
      totalPages: 4,
    });

    render(<CrowdEntries />);

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 4')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() => {
      expect(spy).toHaveBeenLastCalledWith(
        expect.objectContaining({ pageNumber: 2, pageSize: 10 })
      );
    });

    const rowsGroup = screen.getByRole('group', { name: 'Rows per page' });
    fireEvent.click(within(rowsGroup).getByRole('button', { name: '20' }));
    await waitFor(() => {
      expect(spy).toHaveBeenLastCalledWith(
        expect.objectContaining({ pageNumber: 1, pageSize: 20 })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Last 7 Days' }));
    await waitFor(() => {
      const lastCall = spy.mock.calls[spy.mock.calls.length - 1][0];
      expect(lastCall.toUtc - lastCall.fromUtc).toBeGreaterThan(5 * 24 * 60 * 60 * 1000);
    });
  });

  it('renders error state with retry and empty state cleanly', async () => {
    const spy = vi
      .spyOn(analyticsApi, 'getEntryExit')
      .mockRejectedValueOnce(new Error('Network timeout'))
      .mockResolvedValueOnce({
        records: [],
        totalRecords: 0,
        totalPages: 1,
      });

    render(<CrowdEntries />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByText('Network timeout')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('No entry records found')).toBeInTheDocument();
    });
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
