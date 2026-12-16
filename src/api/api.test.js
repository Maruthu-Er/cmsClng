import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  API_BASE_URL,
  ApiError,
  apiClient,
  clearToken,
  getToken,
  onUnauthorized,
  setToken,
} from './client.js';
import { decodeToken, isTokenExpired, login } from './auth.js';
import { getSiteById, getSites } from './sites.js';
import {
  getDemographics,
  getDwell,
  getEntryExit,
  getFootfall,
  getOccupancy,
  getTodayAndYesterdayRanges,
} from './analytics.js';

function createJwt(payload) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.signature`;
}

describe('API layer', () => {
  beforeEach(() => {
    clearToken();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearToken();
  });

  it('attaches Authorization header and handles 401 by clearing auth', async () => {
    const token = createJwt({ sub: 'u1', email: 'a@b.com', exp: 9999999999 });
    setToken(token);
    expect(getToken()).toBe(token);

    const unauthSpy = vi.fn();
    const unsubscribe = onUnauthorized(unauthSpy);

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
        })
      );

    const res = await apiClient.get('/api/sites');
    expect(res).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/sites`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: `Bearer ${token}`,
        }),
      })
    );

    await expect(apiClient.get('/api/sites')).rejects.toBeInstanceOf(ApiError);
    expect(getToken()).toBeNull();
    expect(unauthSpy).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('logs in and decodes JWT payload', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const token = createJwt({
      sub: 'user-1',
      email: 'ops@kloudspot.com',
      name: 'Ops Lead',
      role: 'admin',
      exp: futureExp,
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ token }), { status: 200 })
    );

    const result = await login({
      email: 'ops@kloudspot.com',
      password: 'secret',
    });
    expect(result).toEqual({ token });

    const decoded = decodeToken(token);
    expect(decoded).toEqual({
      sub: 'user-1',
      email: 'ops@kloudspot.com',
      name: 'Ops Lead',
      role: 'admin',
      exp: futureExp,
    });
    expect(isTokenExpired(token)).toBe(false);

    const expiredToken = createJwt({ sub: 'user-1', exp: 1000 });
    expect(isTokenExpired(expiredToken)).toBe(true);
  });

  it('calls sites endpoints correctly', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ siteId: 's1', name: 'Mall' }]), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ siteId: 's1', name: 'Mall' }), {
          status: 200,
        })
      );

    const sites = await getSites();
    expect(sites).toHaveLength(1);
    const site = await getSiteById('s1');
    expect(site.siteId).toBe('s1');

    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/sites`);
    expect(fetchMock.mock.calls[1][0]).toBe(`${API_BASE_URL}/api/sites/s1`);
  });

  it('calls analytics endpoints and computes today/yesterday UTC ranges', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() =>
        Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      );

    const params = { siteId: 's1', fromUtc: 1000, toUtc: 2000 };
    await getFootfall(params);
    await getDwell(params);
    await getOccupancy(params);
    await getDemographics(params);
    await getEntryExit({ ...params, pageSize: 25, pageNumber: 2 });

    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual([
      `${API_BASE_URL}/api/analytics/footfall`,
      `${API_BASE_URL}/api/analytics/dwell`,
      `${API_BASE_URL}/api/analytics/occupancy`,
      `${API_BASE_URL}/api/analytics/demographics`,
      `${API_BASE_URL}/api/analytics/entry-exit`,
    ]);

    const now = Date.UTC(2026, 11, 15, 14, 30, 0);
    const ranges = getTodayAndYesterdayRanges(now);
    expect(ranges.today.fromUtc).toBe(Date.UTC(2026, 11, 15, 0, 0, 0));
    expect(ranges.today.toUtc).toBe(now);
    expect(ranges.yesterday.fromUtc).toBe(Date.UTC(2026, 11, 14, 0, 0, 0));
    expect(ranges.yesterday.toUtc).toBe(Date.UTC(2026, 11, 15, 0, 0, 0) - 1);
  });
});
