// All data comes from the Express backend. The UI never holds sample data.
const BASE_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'floodwatch_admin_token';

let onUnauthorized = () => {};

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

async function request(path, { method = 'GET', body, params } = {}) {
  const query = params && Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
  const token = tokenStore.get();

  const response = await fetch(`${BASE_URL}${path}${query}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

if (response.status === 401 && path !== '/auth/google') {
    onUnauthorized();
    throw new Error('Your session has expired. Sign in again.');
  }

  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.message || 'Something went wrong.');
  return data;
}

/*
 * Expected backend contract
 *
 * Watershed: { name, sensorCount }
 * Sensor:    { id, code, name, deviceStatus: 'online'|'offline', waterLevelCm,
 *              trend: 'up'|'down'|'steady', status: 'normal'|'rising'|'flooded'|null,
 *              lastSeen: ISO string, thresholdCm, latitude, longitude }
 * Reading:   { timestamp: ISO string, depthCm }
 * Log:       { id, timestamp, level: 'info'|'warning'|'error', source, message }
 */
export const api = {
loginWithGoogle: (credential) => request('/auth/google', { method: 'POST', body: { credential } }),
  getMe: () => request('/auth/me'),

  getWatershed: () => request('/admin/watershed'),
  getSensors: () => request('/admin/sensors'),
  getSensorReadings: (id, hours = 6) =>
    request(`/admin/sensors/${id}/readings`, { params: { hours } }),
  createSensor: (payload) => request('/admin/sensors', { method: 'POST', body: payload }),
  updateSensor: (id, payload) => request(`/admin/sensors/${id}`, { method: 'PUT', body: payload }),
  deleteSensor: (id) => request(`/admin/sensors/${id}`, { method: 'DELETE' }),

  getApiConfig: () => request('/admin/api-config'),
  updateApiConfig: (payload) => request('/admin/api-config', { method: 'PUT', body: payload }),
  regenerateApiKey: () => request('/admin/api-config/regenerate-key', { method: 'POST' }),

  getLogs: (params) => request('/admin/logs', { params }),
};