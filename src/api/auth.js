import { apiClient } from './client.js';

/**
 * Authenticate with email and password.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ token: string }>}
 */
export async function login({ email, password }) {
  const data = await apiClient.post(
    '/api/auth/login',
    { email, password },
    { skipAuth: true, skipUnauthorizedHandler: true }
  );
  return { token: data?.token };
}

/**
 * Decode a JWT payload without verifying signature.
 * @param {string} token
 * @returns {{ sub: string | null, email: string | null, name: string | null, role: string | null, exp: number | null } | null}
 */
export function decodeToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const jsonString = decodeURIComponent(
      Array.from(binary, (char) =>
        `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`
      ).join('')
    );
    const payload = JSON.parse(jsonString);
    return {
      sub: payload.sub ?? null,
      email: payload.email ?? null,
      name: payload.name ?? null,
      role: payload.role ?? null,
      exp: typeof payload.exp === 'number' ? payload.exp : null,
    };
  } catch {
    return null;
  }
}

/**
 * Check whether a JWT is expired (or malformed).
 * @param {string} token
 * @returns {boolean}
 */
export function isTokenExpired(token) {
  const decoded = decodeToken(token);
  if (!decoded) {
    return true;
  }
  if (decoded.exp === null) {
    return false;
  }
  return decoded.exp * 1000 <= Date.now();
}
