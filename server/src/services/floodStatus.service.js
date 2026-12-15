import crypto from 'node:crypto';
import { supabase } from '../config/db.js';

export const DEFAULT_OFFLINE_AFTER_MIN = 10;
export const DEFAULT_POLL_INTERVAL_SEC = 30;
export const DEFAULT_WATERSHED_NAME = 'Caloocan City';

export const ADMIN_STATUS_MAP = {
  normal: 'normal',
  advisory: 'rising',
  warning: 'rising',
  flooded: 'flooded',
};

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function maskSecret(secret) {
  if (!secret || secret.length < 8) return '••••••••';
  return `${secret.slice(0, 6)}••••••••${secret.slice(-4)}`;
}

export function minutesAgo(iso) {
  return iso ? (Date.now() - new Date(iso).getTime()) / 60000 : Infinity;
}

export function trendOf(latest, previous) {
  if (latest == null || previous == null) return 'steady';
  const diff = Number(latest) - Number(previous);
  if (diff > 0.5) return 'up';
  if (diff < -0.5) return 'down';
  return 'steady';
}

export function formatSensorCode(id) {
  return `SN-${String(id).padStart(3, '0')}`;
}

export function classifyWaterLevel(depthCm, sensor) {
  if (depthCm >= Number(sensor.flood_cm)) return 'flooded';
  if (depthCm >= Number(sensor.warning_cm)) return 'warning';
  if (depthCm >= Number(sensor.advisory_cm)) return 'advisory';
  return 'normal';
}

export async function getSetting(key) {
  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();

  if (error) {
    console.error(`Failed to read setting "${key}":`, error);
    return null;
  }
  return data?.value ?? null;
}

export async function upsertSetting(key, value) {
  const { error } = await supabase.from('settings').upsert(
    {
      key,
      value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  return error;
}

export async function getOfflineAfterMin() {
  const config = await getSetting('api_config');
  const val = Number(config?.offlineAfterMin);
  return Number.isFinite(val) && val >= 1 ? val : DEFAULT_OFFLINE_AFTER_MIN;
}

export async function getRecentReadingsForSensor(sensorId, limit = 2) {
  const { data } = await supabase
    .from('readings')
    .select('water_level_cm, recorded_at')
    .eq('sensor_id', sensorId)
    .order('recorded_at', { ascending: false })
    .limit(limit);

  return data ?? [];
}

export async function getSensorReadingsSince(sensorId, hours = 6) {
  const clampedHours = Math.min(Math.max(parseFloat(hours) || 6, 1), 168);
  const since = new Date(Date.now() - clampedHours * 3600 * 1000).toISOString();

  return supabase
    .from('readings')
    .select('recorded_at, water_level_cm')
    .eq('sensor_id', sensorId)
    .gte('recorded_at', since)
    .not('water_level_cm', 'is', null)
    .order('recorded_at', { ascending: true });
}

export function formatAdminSensor(sensor, recentReadings, offlineAfterMin) {
  const latest = recentReadings?.[0]?.water_level_cm ?? null;
  const previous = recentReadings?.[1]?.water_level_cm ?? null;
  const online = minutesAgo(sensor.last_seen_at) <= offlineAfterMin;

  return {
    id: String(sensor.id),
    code: formatSensorCode(sensor.id),
    name: sensor.name,
    deviceStatus: online ? 'online' : 'offline',
    waterLevelCm: latest == null ? null : Number(latest),
    trend: trendOf(latest, previous),
    status: online ? ADMIN_STATUS_MAP[sensor.status] ?? null : null,
    lastSeen: sensor.last_seen_at,
    thresholdCm: Number(sensor.flood_cm),
    latitude: sensor.latitude,
    longitude: sensor.longitude,
  };
}

export function formatClientSensor(sensor, recentReadings, offlineAfterMin) {
  const latest = recentReadings?.[0];
  const previous = recentReadings?.[1];
  const online = minutesAgo(sensor.last_seen_at) <= offlineAfterMin;
  const mappedStatus = online ? ADMIN_STATUS_MAP[sensor.status] ?? 'normal' : 'offline';

  return {
    id: String(sensor.id),
    code: formatSensorCode(sensor.id),
    name: sensor.name,
    area: sensor.location_name,
    latitude: sensor.latitude,
    longitude: sensor.longitude,
    floodArea: sensor.flood_area ?? null,
    status: mappedStatus,
    depthCm: latest?.water_level_cm == null ? 0 : Number(latest.water_level_cm),
    trend: trendOf(latest?.water_level_cm ?? null, previous?.water_level_cm ?? null),
    recordedAt: latest?.recorded_at ?? sensor.last_seen_at ?? null,
  };
}

export async function syncFloodEvent(sensor, nextStatus, depthCm, recordedAt) {
  const { data: active } = await supabase
    .from('flood_events')
    .select('id, severity, peak_level_cm')
    .eq('sensor_id', sensor.id)
    .is('ended_at', null)
    .maybeSingle();

  if (nextStatus === 'normal') {
    if (active) {
      await supabase
        .from('flood_events')
        .update({ ended_at: recordedAt })
        .eq('id', active.id);
    }
    return;
  }

  const rank = { advisory: 1, warning: 2, flooded: 3 };
  if (!active) {
    await supabase.from('flood_events').insert({
      sensor_id: sensor.id,
      severity: nextStatus,
      peak_level_cm: depthCm,
      started_at: recordedAt,
    });
    return;
  }

  const nextSeverity =
    (rank[nextStatus] ?? 0) > (rank[active.severity] ?? 0) ? nextStatus : active.severity;
  const nextPeak = Math.max(Number(active.peak_level_cm), depthCm);

  if (nextSeverity !== active.severity || nextPeak !== Number(active.peak_level_cm)) {
    await supabase
      .from('flood_events')
      .update({ severity: nextSeverity, peak_level_cm: nextPeak })
      .eq('id', active.id);
  }
}
