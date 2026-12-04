const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const isApiConfigured = BASE_URL !== '';

async function get(path, signal) {
  const res = await fetch(`${BASE_URL}${path}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

export const getSensors = (signal) => get('/api/sensors', signal);
export const getReadings = (id, signal) => get(`/api/sensors/${encodeURIComponent(id)}/readings`, signal);