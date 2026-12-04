export const WATER_STATUS = {
  flooded: { label: 'Flooded', tone: 'danger' },
  rising: { label: 'Rising', tone: 'warning' },
  normal: { label: 'Normal', tone: 'success' },
};

export const TREND_ARROW = { up: '↑', down: '↓', steady: '→' };

export const isAlerting = (sensor) =>
  sensor.deviceStatus === 'online' && (sensor.status === 'flooded' || sensor.status === 'rising');

export const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'medium' }) : '—';

export const minutesSince = (iso) =>
  iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)) : null;