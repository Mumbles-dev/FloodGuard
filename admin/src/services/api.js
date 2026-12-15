import { supabase } from '../lib/supabase.js';

// All data comes from the Express backend. The UI never holds sample data.
const BASE_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'floodwatch_admin_token';

// Kept so older imports don't break. Login now uses the Supabase session.
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onUnauthorized = () => {
  supabase.auth.signOut();
};

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

async function request(path, { method = 'GET', body, params } = {}) {
  const query = params && Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;

  let response;
  try {
    response = await fetch(`${BASE_URL}/api${path}${query}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  if (response.status === 401) {
    onUnauthorized();
    throw new Error('Your session has expired. Sign in again.');
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      `The server sent an unexpected reply (${response.status}). Check that this API route exists.`
    );
  }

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