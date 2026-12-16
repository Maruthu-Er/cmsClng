import { apiClient } from './client.js';

/**
 * Fetch all available sites and their zones.
 * @returns {Promise<Array>}
 */
export function getSites() {
  return apiClient.get('/api/sites');
}

/**
 * Fetch a single site by its siteId.
 * @param {string} id
 * @returns {Promise<Object>}
 */
export function getSiteById(id) {
  return apiClient.get(`/api/sites/${encodeURIComponent(id)}`);
}
