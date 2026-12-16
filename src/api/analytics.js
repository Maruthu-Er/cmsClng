import { apiClient } from './client.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Return UTC epoch millisecond ranges for today (00:00:00.000 UTC to now)
 * and yesterday (full previous UTC day).
 * @param {number} [now=Date.now()]
 * @returns {{ today: { fromUtc: number, toUtc: number }, yesterday: { fromUtc: number, toUtc: number } }}
 */
export function getTodayAndYesterdayRanges(now = Date.now()) {
  const current = new Date(now);
  const startOfTodayUtc = Date.UTC(
    current.getUTCFullYear(),
    current.getUTCMonth(),
    current.getUTCDate()
  );
  const startOfYesterdayUtc = startOfTodayUtc - MS_PER_DAY;

  return {
    today: {
      fromUtc: startOfTodayUtc,
      toUtc: now,
    },
    yesterday: {
      fromUtc: startOfYesterdayUtc,
      toUtc: startOfTodayUtc - 1,
    },
  };
}

/**
 * Total entry count during the period.
 * @param {{ siteId: string, fromUtc: number, toUtc: number }} params
 */
export function getFootfall({ siteId, fromUtc, toUtc }) {
  return apiClient.post('/api/analytics/footfall', { siteId, fromUtc, toUtc });
}

/**
 * Average dwell duration in minutes for the period.
 * @param {{ siteId: string, fromUtc: number, toUtc: number }} params
 */
export function getDwell({ siteId, fromUtc, toUtc }) {
  return apiClient.post('/api/analytics/dwell', { siteId, fromUtc, toUtc });
}

/**
 * Hourly average occupancy buckets.
 * @param {{ siteId: string, fromUtc: number, toUtc: number }} params
 */
export function getOccupancy({ siteId, fromUtc, toUtc }) {
  return apiClient.post('/api/analytics/occupancy', { siteId, fromUtc, toUtc });
}

/**
 * Hourly male/female count buckets.
 * @param {{ siteId: string, fromUtc: number, toUtc: number }} params
 */
export function getDemographics({ siteId, fromUtc, toUtc }) {
  return apiClient.post('/api/analytics/demographics', { siteId, fromUtc, toUtc });
}

/**
 * Paginated entry-exit session history.
 * @param {{ siteId: string, fromUtc: number, toUtc: number, pageSize?: number, pageNumber?: number }} params
 */
export function getEntryExit({
  siteId,
  fromUtc,
  toUtc,
  pageSize = 50,
  pageNumber = 1,
}) {
  return apiClient.post('/api/analytics/entry-exit', {
    siteId,
    fromUtc,
    toUtc,
    pageSize,
    pageNumber,
  });
}
