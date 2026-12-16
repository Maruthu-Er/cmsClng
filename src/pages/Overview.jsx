import { useEffect, useMemo, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  Clock,
  MapPin,
  Footprints,
  Radio,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Building2,
  ShieldAlert,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useCountUp } from '../hooks/useCountUp.js';
import {
  getTodayAndYesterdayRanges,
  getFootfall,
  getDwell,
  getOccupancy,
  getDemographics,
  getEntryExit,
} from '../api/analytics.js';
import { BentoCard } from '../components/BentoCard/BentoCard.jsx';
import { SiteDropdown } from '../components/SiteDropdown/SiteDropdown.jsx';
import { KpiCard } from '../components/KpiCard/KpiCard.jsx';
import { CapacityBar } from '../components/CapacityBar/CapacityBar.jsx';
import { OccupancyChart } from '../components/Charts/OccupancyChart.jsx';
import { DemographicsChart } from '../components/Charts/DemographicsChart.jsx';
import { Skeleton, SkeletonText } from '../components/Skeleton/Skeleton.jsx';
import './Overview.css';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getUserDisplayName(user) {
  if (user?.name && user.name.trim()) return user.name.trim();
  if (user?.email) return user.email.split('@')[0];
  return 'Operator';
}

function formatBucketTime(localStr, utcMs) {
  if (typeof localStr === 'string' && localStr.includes(' ')) {
    const timePart = localStr.split(' ')[1];
    if (timePart) {
      return timePart.slice(0, 5);
    }
  }
  if (typeof utcMs === 'number') {
    return new Date(utcMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return '';
}

function formatEntryTime(localStr, utcMs) {
  if (typeof localStr === 'string' && localStr.includes(' ')) {
    return localStr.split(' ')[1]?.slice(0, 5) || localStr;
  }
  if (typeof utcMs === 'number') {
    return new Date(utcMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return '—';
}

function formatAlertTime(ts) {
  if (!ts) return 'Just now';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return String(ts);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function computePercentDelta(todayVal, yesterdayVal) {
  if (
    typeof todayVal !== 'number' ||
    typeof yesterdayVal !== 'number' ||
    yesterdayVal <= 0
  ) {
    return null;
  }
  return Math.round(((todayVal - yesterdayVal) / yesterdayVal) * 100);
}

export function Overview() {
  const { user } = useAuth();
  const { sites, selectedSiteId, setSelectedSiteId, selectedSite, loadingSites } =
    useSite();
  const { connected, liveOccupancy, zoneOccupancy, genderCount, alerts } =
    useSocket();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [trendRange, setTrendRange] = useState('24h');
  const [alertsAtBottom, setAlertsAtBottom] = useState(false);

  const [analytics, setAnalytics] = useState({
    todayFootfall: 0,
    yesterdayFootfall: 0,
    todayDwell: 0,
    yesterdayDwell: 0,
    occupancyBuckets: [],
    demographicsBuckets: [],
    recentEntries: [],
  });

  const loadAnalytics = useCallback(async () => {
    if (!selectedSiteId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    const { today, yesterday } = getTodayAndYesterdayRanges();
    const now = Date.now();
    const chartRange =
      trendRange === '24h'
        ? { fromUtc: now - 24 * 60 * 60 * 1000, toUtc: now }
        : today;

    try {
      const results = await Promise.allSettled([
        getFootfall({ siteId: selectedSiteId, ...today }),
        getFootfall({ siteId: selectedSiteId, ...yesterday }),
        getDwell({ siteId: selectedSiteId, ...today }),
        getDwell({ siteId: selectedSiteId, ...yesterday }),
        getOccupancy({ siteId: selectedSiteId, ...chartRange }),
        getDemographics({ siteId: selectedSiteId, ...chartRange }),
        getEntryExit({
          siteId: selectedSiteId,
          ...today,
          pageSize: 5,
          pageNumber: 1,
        }),
      ]);

      const [
        todayFootfallRes,
        yesterdayFootfallRes,
        todayDwellRes,
        yesterdayDwellRes,
        occupancyRes,
        demographicsRes,
        entriesRes,
      ] = results;

      const allFailed = results.every((r) => r.status === 'rejected');
      if (allFailed) {
        throw new Error('Unable to load site analytics. Please try again.');
      }

      setAnalytics({
        todayFootfall:
          todayFootfallRes.status === 'fulfilled'
            ? (todayFootfallRes.value?.footfall ?? 0)
            : 0,
        yesterdayFootfall:
          yesterdayFootfallRes.status === 'fulfilled'
            ? (yesterdayFootfallRes.value?.footfall ?? 0)
            : 0,
        todayDwell:
          todayDwellRes.status === 'fulfilled'
            ? (todayDwellRes.value?.avgDwellMinutes ?? 0)
            : 0,
        yesterdayDwell:
          yesterdayDwellRes.status === 'fulfilled'
            ? (yesterdayDwellRes.value?.avgDwellMinutes ?? 0)
            : 0,
        occupancyBuckets:
          occupancyRes.status === 'fulfilled' &&
            Array.isArray(occupancyRes.value?.buckets)
            ? occupancyRes.value.buckets
            : [],
        demographicsBuckets:
          demographicsRes.status === 'fulfilled' &&
            Array.isArray(demographicsRes.value?.buckets)
            ? demographicsRes.value.buckets
            : [],
        recentEntries:
          entriesRes.status === 'fulfilled' &&
            Array.isArray(entriesRes.value?.records)
            ? entriesRes.value.records.slice(0, 5)
            : [],
      });
    } catch (err) {
      setError(err?.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [selectedSiteId, refreshTick, trendRange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const fallbackOccupancy = useMemo(() => {
    const buckets = analytics.occupancyBuckets;
    if (!buckets.length) return 0;
    const latest = buckets[buckets.length - 1];
    return Math.round(latest?.avg ?? 0);
  }, [analytics.occupancyBuckets]);

  const currentOccupancy =
    typeof liveOccupancy === 'number' ? liveOccupancy : fallbackOccupancy;
  const animatedOccupancy = useCountUp(currentOccupancy, { duration: 750 });

  const estimatedCapacity = useMemo(() => {
    const zonesCount = selectedSite?.zones?.length || 1;
    const baseCapacity = Math.max(150, zonesCount * 80);
    if (currentOccupancy <= baseCapacity) return baseCapacity;
    return Math.ceil((currentOccupancy * 1.25) / 50) * 50;
  }, [selectedSite, currentOccupancy]);

  const footfallDelta = computePercentDelta(
    analytics.todayFootfall,
    analytics.yesterdayFootfall
  );
  const dwellDelta = computePercentDelta(
    analytics.todayDwell,
    analytics.yesterdayDwell
  );

  const occupancyChartData = useMemo(() => {
    const base = analytics.occupancyBuckets.map((bucket) => ({
      time: formatBucketTime(bucket.local, bucket.utc),
      occupancy: Math.round(bucket.avg ?? 0),
    }));
    if (typeof liveOccupancy === 'number') {
      return [...base, { time: 'Live', occupancy: Math.round(liveOccupancy) }];
    }
    return base;
  }, [analytics.occupancyBuckets, liveOccupancy]);

  const demographicsTimelineData = useMemo(
    () =>
      analytics.demographicsBuckets.map((bucket) => ({
        time: formatBucketTime(bucket.local, bucket.utc),
        male: bucket.male ?? 0,
        female: bucket.female ?? 0,
      })),
    [analytics.demographicsBuckets]
  );

  const genderTotals = useMemo(() => {
    const liveTotal = (genderCount?.male || 0) + (genderCount?.female || 0);
    if (liveTotal > 0) {
      return {
        male: genderCount.male || 0,
        female: genderCount.female || 0,
      };
    }
    return demographicsTimelineData.reduce(
      (acc, row) => ({
        male: acc.male + (Number(row.male) || 0),
        female: acc.female + (Number(row.female) || 0),
      }),
      { male: 0, female: 0 }
    );
  }, [genderCount, demographicsTimelineData]);

  const genderRatioDisplay = useMemo(() => {
    const total = genderTotals.male + genderTotals.female;
    if (total === 0) return '—';
    const malePct = Math.round((genderTotals.male / total) * 100);
    const femalePct = 100 - malePct;
    return `${malePct}% / ${femalePct}%`;
  }, [genderTotals]);

  const zones = selectedSite?.zones || [];
  const recentAlerts = alerts.slice(0, 6);

  return (
    <div className="overview-page">
      {/* Greeting Header */}
      <motion.header
        className="overview-header"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="overview-header__titles">
          <h1 className="overview-header__greeting">
            {getGreeting()}, {getUserDisplayName(user)}
          </h1>
          <p className="overview-header__subtitle">
            {selectedSite
              ? `Monitoring ${selectedSite.name} · ${selectedSite.city}, ${selectedSite.country}`
              : 'Real-time crowd occupancy and site analytics'}
          </p>
        </div>

        <div className="overview-header__controls">
          {/* <SiteDropdown
            sites={sites}
            selectedSiteId={selectedSiteId}
            onSelect={setSelectedSiteId}
            loading={loadingSites}
            showIcon
            ariaLabel="Select monitoring site"
          /> */}

          <div
            className={`ws-status-badge ${connected ? 'ws-status-badge--live' : 'ws-status-badge--connecting'
              }`}
            role="status"
            aria-live="polite"
          >
            <span
              className={`ws-status-badge__dot ${connected ? 'animate-pulse-dot' : ''
                }`}
              aria-hidden="true"
            />
            <Radio size={14} aria-hidden="true" />
            <span>{connected ? 'Live' : 'Connecting'}</span>
          </div>

          <button
            type="button"
            className="overview-refresh-btn"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={loading}
            aria-label="Refresh analytics"
            title="Refresh analytics"
          >
            <RefreshCw size={15} className={loading ? 'overview-spin' : ''} />
          </button>
        </div>
      </motion.header>

      {error && (
        <div className="overview-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="overview-error__retry"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {/* Bento Row 1: Hero Live Occupancy + 2x2 KPI Grid */}
      <section className="overview-row-1" aria-label="Live occupancy and key metrics">
        <BentoCard
          className="overview-hero-card"
          stagger={1}
          title="Live Occupancy"
          subtitle={
            typeof liveOccupancy === 'number'
              ? 'Real-time Socket.IO stream active'
              : 'Latest hourly occupancy snapshot'
          }
          action={
            <span
              className={`trend-pill ${connected ? 'trend-pill--indigo' : 'trend-pill--amber'
                }`}
            >
              <Activity size={13} aria-hidden="true" />
              <span>{connected ? 'Streaming' : 'Syncing'}</span>
            </span>
          }
        >
          {loading && liveOccupancy === null ? (
            <div className="overview-hero__loading">
              <Skeleton width="42%" height={56} />
              <SkeletonText lines={2} />
            </div>
          ) : (
            <div className="overview-hero__content">
              <div className="overview-hero__figure-row">
                <span className="overview-hero__number">
                  {new Intl.NumberFormat().format(animatedOccupancy)}
                </span>
                <span className="overview-hero__unit">people on site</span>
              </div>

              <div className="overview-zones-grid">
                {zones.length === 0 ? (
                  <p className="overview-zones-empty">
                    No zones configured for this site.
                  </p>
                ) : (
                  zones.map((zone) => {
                    const count = zoneOccupancy[zone.zoneId] ?? 0;
                    const level = String(zone.securityLevel || 'low').toLowerCase();
                    return (
                      <div key={zone.zoneId} className="zone-mini-card">
                        <div className="zone-mini-card__top">
                          <span className="zone-mini-card__name">{zone.name}</span>
                          <span
                            className={`zone-mini-card__sec zone-mini-card__sec--${level}`}
                          >
                            {level}
                          </span>
                        </div>
                        <div className="zone-mini-card__count">
                          {new Intl.NumberFormat().format(count)}
                          <span className="zone-mini-card__label">inside</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </BentoCard>

        <div className="overview-kpi-grid">
          <KpiCard
            title="Today's Footfall"
            value={analytics.todayFootfall}
            delta={footfallDelta}
            deltaLabel="vs yesterday"
            icon={Footprints}
            variant="coral"
            stagger={2}
            loading={loading}
          />
          <KpiCard
            title="Avg Dwell Time"
            value={Math.round(analytics.todayDwell * 10) / 10}
            unit="min"
            delta={dwellDelta}
            deltaLabel="vs yesterday"
            icon={Clock}
            stagger={3}
            loading={loading}
          />
          <KpiCard
            title="Active Zones"
            value={zones.length}
            deltaLabel={selectedSite?.timezone || 'Site zones monitored'}
            icon={MapPin}
            stagger={4}
            loading={loadingSites}
          />
          <KpiCard
            title="Male / Female Ratio"
            value={genderRatioDisplay}
            deltaLabel={`${new Intl.NumberFormat().format(genderTotals.male)} M · ${new Intl.NumberFormat().format(genderTotals.female)} F`}
            icon={Users}
            stagger={5}
            loading={loading && genderTotals.male + genderTotals.female === 0}
          />
        </div>
      </section>

      {/* Bento Row 2: CapacityBar + OccupancyChart + DemographicsChart */}
      <section className="overview-row-2" aria-label="Capacity and analytics charts">
        <BentoCard
          className="overview-capacity-card"
          stagger={6}
          title="Venue Capacity"
          subtitle={`Estimated threshold based on ${zones.length || 1} active zone${zones.length === 1 ? '' : 's'}`}
        >
          <CapacityBar
            current={currentOccupancy}
            capacity={estimatedCapacity}
            label={selectedSite?.name || 'Site Occupancy'}
          />
        </BentoCard>

        <BentoCard
          className="overview-chart-card"
          stagger={7}
          title="Occupancy Trend"
          subtitle={
            trendRange === '24h'
              ? 'Hourly average occupancy (last 24h)'
              : 'Hourly average occupancy today'
          }
          action={
            <div className="chart-segmented" role="tablist" aria-label="Occupancy timeframe">
              <button
                type="button"
                role="tab"
                aria-selected={trendRange === '24h'}
                className={`chart-segmented__btn ${trendRange === '24h' ? 'chart-segmented__btn--active' : ''
                  }`}
                onClick={() => setTrendRange('24h')}
              >
                24h
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={trendRange === 'today'}
                className={`chart-segmented__btn ${trendRange === 'today' ? 'chart-segmented__btn--active' : ''
                  }`}
                onClick={() => setTrendRange('today')}
              >
                Today
              </button>
            </div>
          }
        >
          <OccupancyChart data={occupancyChartData} loading={loading} height={260} />
        </BentoCard>

        <BentoCard
          className="overview-chart-card"
          stagger={8}
          title="Visitor Demographics"
          subtitle={
            trendRange === '24h'
              ? 'Hourly male & female distribution (last 24h)'
              : 'Hourly male & female distribution today'
          }
        >
          <DemographicsChart
            timelineData={demographicsTimelineData}
            breakdownData={genderTotals}
            loading={loading}
            height={230}
          />
        </BentoCard>
      </section>

      {/* Bento Row 3: Recent Crowd Entries + Live Zone Alerts */}
      <section className="overview-row-3" aria-label="Recent entries and live alerts">
        <BentoCard
          className="overview-entries-card"
          stagger={9}
          title="Recent Crowd Entries"
          subtitle="Latest 5 visitor sessions today"
          action={
            <Link to="/entries" className="overview-link-pill">
              <span>View all</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <SkeletonText lines={5} gap={14} />
          ) : analytics.recentEntries.length === 0 ? (
            <div className="overview-empty-state">
              No entry-exit records found for today.
            </div>
          ) : (
            <ul className="recent-entries-list">
              {analytics.recentEntries.map((entry, idx) => {
                const isInside = !entry.exitUtc && !entry.exitLocal;
                return (
                  <li
                    key={entry.personId ? `${entry.personId}-${idx}` : idx}
                    className="recent-entry-item"
                  >
                    <div className="recent-entry-item__main">
                      <span className="recent-entry-item__avatar" aria-hidden="true">
                        {(entry.personName || 'V').slice(0, 2).toUpperCase()}
                      </span>
                      <div className="recent-entry-item__info">
                        <span className="recent-entry-item__name">
                          {entry.personName || 'Unknown Visitor'}
                        </span>
                        <span className="recent-entry-item__meta">
                          {entry.zoneName || 'Main Zone'} ·{' '}
                          {formatEntryTime(entry.entryLocal, entry.entryUtc)}
                        </span>
                      </div>
                    </div>
                    <div className="recent-entry-item__right">
                      {isInside ? (
                        <span className="trend-pill trend-pill--indigo">
                          Still Inside
                        </span>
                      ) : (
                        <span className="recent-entry-item__dwell">
                          {Math.round(entry.dwellMinutes ?? 0)}m dwell
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </BentoCard>

        <BentoCard
          className="overview-alerts-card"
          stagger={10}
          title="Live Zone Alerts"
          subtitle="Real-time entry & exit events"
          action={
            <span className="trend-pill trend-pill--indigo">
              <ShieldAlert size={13} aria-hidden="true" />
              <span>{alerts.length} events</span>
            </span>
          }
        >
          {recentAlerts.length === 0 ? (
            <div className="overview-empty-state">
              Listening for real-time zone entry and exit alerts...
            </div>
          ) : (
            <div
              className={`live-alerts-scroll-wrap ${recentAlerts.length > 4 && !alertsAtBottom
                ? 'live-alerts-scroll-wrap--more'
                : ''
                }`}
            >
              <ul
                className="live-alerts-list"
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const atBottom =
                    el.scrollHeight - el.scrollTop - el.clientHeight <= 8;
                  setAlertsAtBottom(atBottom);
                }}
              >
                {recentAlerts.map((alert, idx) => {
                  const direction =
                    String(alert.direction || alert.action || 'entry').toLowerCase() ===
                      'exit'
                      ? 'exit'
                      : 'entry';
                  const severity = String(alert.severity || 'low').toLowerCase();
                  return (
                    <li
                      key={alert.eventId || `${alert.ts || idx}-${idx}`}
                      className="live-alert-item"
                    >
                      <span
                        className={`live-alert-item__dir live-alert-item__dir--${direction}`}
                        aria-hidden="true"
                      >
                        {direction === 'entry' ? (
                          <ArrowDownLeft size={15} />
                        ) : (
                          <ArrowUpRight size={15} />
                        )}
                      </span>
                      <div className="live-alert-item__body">
                        <div className="live-alert-item__top">
                          <span className="live-alert-item__person">
                            {alert.personName || 'Visitor'}
                          </span>
                          <span className={`alert-badge alert-badge--${severity}`}>
                            {severity}
                          </span>
                        </div>
                        <span className="live-alert-item__meta">
                          {direction === 'entry' ? 'Entered' : 'Exited'}{' '}
                          {alert.zoneName || 'Zone'} · {formatAlertTime(alert.ts)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {recentAlerts.length > 4 && !alertsAtBottom && (
                <div className="live-alerts-scroll-hint" aria-hidden="true">
                  Scroll for more ↓
                </div>
              )}
            </div>
          )}
        </BentoCard>
      </section>
    </div>
  );
}

export default Overview;
