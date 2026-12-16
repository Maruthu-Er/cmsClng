import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Users,
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Clock,
  X,
} from 'lucide-react';
import { getEntryExit, getTodayAndYesterdayRanges } from '../api/analytics.js';
import { useSite } from '../context/SiteContext.jsx';
import { BentoCard } from '../components/BentoCard/BentoCard.jsx';
import { SkeletonTable } from '../components/Skeleton/Skeleton.jsx';
import './CrowdEntries.css';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const PAGE_SIZE_OPTIONS = [10, 20, 50];
const GENDER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];
const DATE_RANGE_OPTIONS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
];

function getInitials(name) {
  const cleaned = String(name || 'Unknown Visitor').trim();
  if (!cleaned) return 'UV';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function normalizeGender(gender) {
  const g = String(gender || '').trim().toLowerCase();
  if (g === 'male' || g === 'm') return 'male';
  if (g === 'female' || g === 'f') return 'female';
  return 'other';
}

function formatGenderLabel(genderKey) {
  if (genderKey === 'male') return 'Male';
  if (genderKey === 'female') return 'Female';
  return 'Other';
}

function normalizeSeverity(severity) {
  const s = String(severity || 'low').trim().toLowerCase();
  if (s === 'high' || s === 'critical') return 'high';
  if (s === 'medium' || s === 'warn' || s === 'warning') return 'medium';
  return 'low';
}

function formatTimestamp(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDwellMinutes(minutes) {
  if (typeof minutes !== 'number' || Number.isNaN(minutes) || minutes < 0) {
    return '—';
  }
  const rounded = Math.round(minutes);
  if (rounded < 60) {
    return `${rounded}m`;
  }
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function resolveDwellDisplay(record) {
  if (typeof record.dwellMinutes === 'number') {
    return formatDwellMinutes(record.dwellMinutes);
  }
  if (typeof record.dwell === 'number') {
    return formatDwellMinutes(record.dwell);
  }
  if (typeof record.dwellTime === 'number') {
    return formatDwellMinutes(record.dwellTime);
  }
  if (typeof record.dwellTime === 'string' && record.dwellTime.trim()) {
    return record.dwellTime.trim();
  }

  const entryVal = record.entryUtc ?? record.entryLocal ?? record.entryTime;
  const exitVal = record.exitUtc ?? record.exitLocal ?? record.exitTime;
  if (entryVal != null && exitVal != null) {
    const entryDate = new Date(entryVal);
    const exitDate = new Date(exitVal);
    if (!Number.isNaN(entryDate.getTime()) && !Number.isNaN(exitDate.getTime())) {
      const diffMinutes = Math.max(0, (exitDate.getTime() - entryDate.getTime()) / 60000);
      return formatDwellMinutes(diffMinutes);
    }
  }
  return '—';
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis-end');
  pages.push(totalPages);
  return pages;
}

export function CrowdEntries() {
  const { selectedSiteId, selectedSite, loadingSites } = useSite();

  const [dateRange, setDateRange] = useState('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [records, setRecords] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const fetchEntries = useCallback(async () => {
    if (!selectedSiteId) {
      setRecords([]);
      setTotalRecords(0);
      setTotalPages(1);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { today } = getTodayAndYesterdayRanges();
      const fromUtc =
        dateRange === '7d' ? today.fromUtc - 6 * MS_PER_DAY : today.fromUtc;
      const toUtc = today.toUtc;

      const response = await getEntryExit({
        siteId: selectedSiteId,
        fromUtc,
        toUtc,
        pageNumber,
        pageSize,
      });

      const rawList = Array.isArray(response)
        ? response
        : response?.records ?? response?.data ?? response?.items ?? response?.entries ?? [];

      const count =
        typeof response?.totalRecords === 'number'
          ? response.totalRecords
          : typeof response?.total === 'number'
            ? response.total
            : typeof response?.totalCount === 'number'
              ? response.totalCount
              : rawList.length;

      const pages =
        typeof response?.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : Math.max(1, Math.ceil(count / pageSize));

      setRecords(rawList);
      setTotalRecords(count);
      setTotalPages(pages);
    } catch (err) {
      setError(err?.message || 'Failed to load crowd entry records.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [selectedSiteId, dateRange, pageNumber, pageSize, reloadTick]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const handleDateRangeChange = (nextRange) => {
    if (nextRange === dateRange) return;
    setDateRange(nextRange);
    setPageNumber(1);
  };

  const handlePageSizeChange = (nextSize) => {
    if (nextSize === pageSize) return;
    setPageSize(nextSize);
    setPageNumber(1);
  };

  const handleSiteResetFilters = () => {
    setSearchQuery('');
    setGenderFilter('all');
  };

  const normalizedRecords = useMemo(() => {
    return records.map((record, index) => {
      const personName =
        record.personName ?? record.visitorName ?? record.name ?? 'Unknown Visitor';
      const zoneName = record.zoneName ?? record.zone ?? 'Main Zone';
      const genderKey = normalizeGender(record.gender ?? record.sex);
      const severity = normalizeSeverity(record.severity ?? record.alertSeverity);
      const entryFormatted = formatTimestamp(
        record.entryLocal ?? record.entryUtc ?? record.entryTime ?? record.enteredAt
      );
      const rawExit =
        record.exitLocal ?? record.exitUtc ?? record.exitTime ?? record.exitedAt ?? null;
      const isStillInside = rawExit === null || rawExit === undefined || rawExit === '';
      const exitFormatted = isStillInside ? null : formatTimestamp(rawExit);
      const dwellFormatted = resolveDwellDisplay(record);
      const id =
        record.id ??
        record.sessionId ??
        record.eventId ??
        `${personName}-${zoneName}-${index}`;

      return {
        id,
        personName,
        initials: getInitials(personName),
        zoneName,
        genderKey,
        genderLabel: formatGenderLabel(genderKey),
        severity,
        entryFormatted: entryFormatted || '—',
        isStillInside,
        exitFormatted: exitFormatted || '—',
        dwellFormatted,
      };
    });
  }, [records]);

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return normalizedRecords.filter((item) => {
      if (genderFilter !== 'all' && item.genderKey !== genderFilter) {
        return false;
      }
      if (query) {
        const matchesName = item.personName.toLowerCase().includes(query);
        const matchesZone = item.zoneName.toLowerCase().includes(query);
        return matchesName || matchesZone;
      }
      return true;
    });
  }, [normalizedRecords, genderFilter, searchQuery]);

  const pageNumbers = useMemo(
    () => buildPageNumbers(pageNumber, totalPages),
    [pageNumber, totalPages]
  );

  const hasActiveClientFilters = searchQuery.trim() !== '' || genderFilter !== 'all';
  const siteLabel = selectedSite?.name || (loadingSites ? 'Loading site...' : 'No site selected');
  const activeInsideCount = useMemo(
    () => filteredRecords.filter((item) => item.isStillInside).length,
    [filteredRecords]
  );

  return (
    <div className="crowd-entries">
      <header className="crowd-entries__top">
        <div className="crowd-entries__heading-group">
          <div className="crowd-entries__title-line">
            <h1 className="crowd-entries__title">Crowd Entries</h1>
            <span className="crowd-entries__total-badge" aria-label={`Total records: ${totalRecords}`}>
              {totalRecords.toLocaleString()} records
            </span>
          </div>
          <div className="crowd-entries__submeta">
            <span className="crowd-entries__site-pill" title="Active site">
              <MapPin size={12} aria-hidden="true" />
              <span>{siteLabel}</span>
            </span>
            {activeInsideCount > 0 && (
              <span className="crowd-entries__active-pill">
                <span className="crowd-entries__pulse-dot" aria-hidden="true" />
                {activeInsideCount} active on page
              </span>
            )}
          </div>
        </div>

        <div
          className="crowd-entries__date-pills"
          role="group"
          aria-label="Date range"
        >
          <Calendar size={14} className="crowd-entries__date-icon" aria-hidden="true" />
          {DATE_RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={dateRange === opt.id}
              className={`crowd-entries__pill ${
                dateRange === opt.id ? 'crowd-entries__pill--active' : ''
              }`}
              onClick={() => handleDateRangeChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <BentoCard className="crowd-entries__card" stagger={1}>
        <div className="crowd-entries__toolbar">
          <div className="crowd-entries__search-wrap">
            <Search size={16} className="crowd-entries__search-icon" aria-hidden="true" />
            <input
              type="search"
              className="crowd-entries__search-input"
              placeholder="Search by visitor name or zone..."
              aria-label="Search by visitor name or zone"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="crowd-entries__search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div
            className="crowd-entries__gender-pills"
            role="group"
            aria-label="Filter by gender"
          >
            {GENDER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={genderFilter === opt.id}
                className={`crowd-entries__pill ${
                  genderFilter === opt.id ? 'crowd-entries__pill--active' : ''
                }`}
                onClick={() => setGenderFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="crowd-entries__content">
          {loading ? (
            <SkeletonTable rows={Math.min(pageSize, 8)} columns={6} />
          ) : error ? (
            <div className="crowd-entries__state crowd-entries__state--error" role="alert">
              <AlertCircle size={28} strokeWidth={1.8} aria-hidden="true" />
              <h2 className="crowd-entries__state-title">Unable to load entries</h2>
              <p className="crowd-entries__state-desc">{error}</p>
              <button
                type="button"
                className="btn-coral"
                onClick={() => setReloadTick((t) => t + 1)}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : !selectedSiteId ? (
            <div className="crowd-entries__state">
              <MapPin size={28} strokeWidth={1.8} aria-hidden="true" />
              <h2 className="crowd-entries__state-title">No site selected</h2>
              <p className="crowd-entries__state-desc">
                Select a site from the top bar to view visitor entry and exit logs.
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="crowd-entries__state">
              <Users size={28} strokeWidth={1.8} aria-hidden="true" />
              <h2 className="crowd-entries__state-title">
                {hasActiveClientFilters ? 'No matching visitors' : 'No entry records found'}
              </h2>
              <p className="crowd-entries__state-desc">
                {hasActiveClientFilters
                  ? 'Try adjusting your search query or gender filter.'
                  : 'No visitor entry or exit sessions were recorded for this period.'}
              </p>
              {hasActiveClientFilters && (
                <button
                  type="button"
                  className="crowd-entries__reset-btn"
                  onClick={handleSiteResetFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="crowd-entries__table-wrap">
                <table className="crowd-entries__table">
                  <thead>
                    <tr>
                      <th scope="col">Visitor Name</th>
                      <th scope="col">Gender</th>
                      <th scope="col">Zone &amp; Severity</th>
                      <th scope="col">Entry Time</th>
                      <th scope="col">Exit Time</th>
                      <th scope="col">Dwell Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="crowd-entries__visitor">
                            <span
                              className={`crowd-entries__avatar crowd-entries__avatar--${item.genderKey}`}
                              aria-hidden="true"
                            >
                              {item.initials}
                            </span>
                            <span className="crowd-entries__visitor-name">
                              {item.personName}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`crowd-entries__gender-badge crowd-entries__gender-badge--${item.genderKey}`}
                          >
                            {item.genderLabel}
                          </span>
                        </td>
                        <td>
                          <div className="crowd-entries__zone-cell">
                            <span className="crowd-entries__zone-name">
                              {item.zoneName}
                            </span>
                            <span
                              className={`crowd-entries__severity-badge crowd-entries__severity-badge--${item.severity}`}
                            >
                              {item.severity}
                            </span>
                          </div>
                        </td>
                        <td className="crowd-entries__time-cell">{item.entryFormatted}</td>
                        <td>
                          {item.isStillInside ? (
                            <span className="crowd-entries__still-inside">
                              <span
                                className="crowd-entries__pulse-dot"
                                aria-hidden="true"
                              />
                              Still Inside
                            </span>
                          ) : (
                            <span className="crowd-entries__time-cell">
                              {item.exitFormatted}
                            </span>
                          )}
                        </td>
                        <td className="crowd-entries__dwell-cell">
                          <span className="crowd-entries__dwell">
                            <Clock size={13} aria-hidden="true" />
                            <span>{item.dwellFormatted}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View (< 768px) */}
              <div className="crowd-entries__mobile-list">
                {filteredRecords.map((item) => (
                  <article key={item.id} className="crowd-entries__mobile-card">
                    <div className="crowd-entries__mobile-top">
                      <div className="crowd-entries__visitor">
                        <span
                          className={`crowd-entries__avatar crowd-entries__avatar--${item.genderKey}`}
                          aria-hidden="true"
                        >
                          {item.initials}
                        </span>
                        <div>
                          <div className="crowd-entries__visitor-name">
                            {item.personName}
                          </div>
                          <div className="crowd-entries__zone-cell">
                            <span className="crowd-entries__zone-name">
                              {item.zoneName}
                            </span>
                            <span
                              className={`crowd-entries__severity-badge crowd-entries__severity-badge--${item.severity}`}
                            >
                              {item.severity}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`crowd-entries__gender-badge crowd-entries__gender-badge--${item.genderKey}`}
                      >
                        {item.genderLabel}
                      </span>
                    </div>

                    <div className="crowd-entries__mobile-meta">
                      <div className="crowd-entries__mobile-field">
                        <span className="crowd-entries__mobile-label">Entry</span>
                        <span className="crowd-entries__time-cell">
                          {item.entryFormatted}
                        </span>
                      </div>
                      <div className="crowd-entries__mobile-field">
                        <span className="crowd-entries__mobile-label">Exit</span>
                        {item.isStillInside ? (
                          <span className="crowd-entries__still-inside">
                            <span
                              className="crowd-entries__pulse-dot"
                              aria-hidden="true"
                            />
                            Still Inside
                          </span>
                        ) : (
                          <span className="crowd-entries__time-cell">
                            {item.exitFormatted}
                          </span>
                        )}
                      </div>
                      <div className="crowd-entries__mobile-field">
                        <span className="crowd-entries__mobile-label">Dwell</span>
                        <span className="crowd-entries__dwell">{item.dwellFormatted}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Server-side Pagination Footer */}
        <footer className="crowd-entries__pagination">
          <div className="crowd-entries__page-size">
            <span className="crowd-entries__page-size-label">Rows</span>
            <div
              className="crowd-entries__size-pills"
              role="group"
              aria-label="Rows per page"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={pageSize === size}
                  disabled={loading}
                  className={`crowd-entries__size-pill ${
                    pageSize === size ? 'crowd-entries__size-pill--active' : ''
                  }`}
                  onClick={() => handlePageSizeChange(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="crowd-entries__page-controls">
            <span className="crowd-entries__page-summary">
              Page {pageNumber} of {totalPages}
            </span>

            <nav className="crowd-entries__page-buttons" aria-label="Pagination">
              <button
                type="button"
                className="crowd-entries__page-btn"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber <= 1 || loading}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                <span>Prev</span>
              </button>

              <div className="crowd-entries__page-numbers">
                {pageNumbers.map((item) =>
                  typeof item === 'string' ? (
                    <span key={item} className="crowd-entries__ellipsis" aria-hidden="true">
                      &hellip;
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      className={`crowd-entries__page-num ${
                        pageNumber === item ? 'crowd-entries__page-num--active' : ''
                      }`}
                      onClick={() => setPageNumber(item)}
                      disabled={loading}
                      aria-label={`Page ${item}`}
                      aria-current={pageNumber === item ? 'page' : undefined}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                className="crowd-entries__page-btn"
                onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                disabled={pageNumber >= totalPages || loading}
                aria-label="Next page"
              >
                <span>Next</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          </div>
        </footer>
      </BentoCard>
    </div>
  );
}

export default CrowdEntries;
