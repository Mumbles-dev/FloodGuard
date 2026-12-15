import crypto from 'node:crypto';
import { supabase } from '../config/db.js';
import {
  DEFAULT_POLL_INTERVAL_SEC,
  DEFAULT_WATERSHED_NAME,
  formatAdminSensor,
  formatSensorCode,
  getOfflineAfterMin,
  getRecentReadingsForSensor,
  getSensorReadingsSince,
  getSetting,
  maskSecret,
  minutesAgo,
  sha256Hex,
  upsertSetting,
} from '../services/floodStatus.service.js';

function validateSensorPayload(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const thresholdCm = Number(body?.thresholdCm);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);

  if (!name) return { error: 'Location name is required' };
  if (!Number.isFinite(thresholdCm) || thresholdCm < 1) {
    return { error: 'Flood threshold must be at least 1 cm' };
  }
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { error: 'Latitude must be between -90 and 90' };
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { error: 'Longitude must be between -180 and 180' };
  }

  const round2 = (n) => Math.round(n * 100) / 100;
  return {
    name,
    locationName:
      typeof body?.locationName === 'string' && body.locationName.trim()
        ? body.locationName.trim()
        : name,
    floodCm: round2(thresholdCm),
    latitude,
    longitude,
  };
}

function buildThresholdsForCreate(floodCm) {
  const round2 = (n) => Math.round(n * 100) / 100;
  return {
    advisory_cm: round2(floodCm * 0.3),
    warning_cm: round2(floodCm * 0.6),
    flood_cm: floodCm,
    mounting_height_cm: round2(floodCm * 2),
  };
}

function buildThresholdsForUpdate(existing, floodCm) {
  const round2 = (n) => Math.round(n * 100) / 100;
  const advisory = Number(existing.advisory_cm);
  const warning = Number(existing.warning_cm);
  const mounting = Number(existing.mounting_height_cm);

  const validExisting =
    advisory < warning && warning < floodCm && floodCm < mounting;

  if (validExisting) {
    return {
      advisory_cm: advisory,
      warning_cm: warning,
      flood_cm: floodCm,
      mounting_height_cm: mounting,
    };
  }

  return {
    advisory_cm: round2(floodCm * 0.3),
    warning_cm: round2(floodCm * 0.6),
    flood_cm: floodCm,
    mounting_height_cm: Math.max(mounting, round2(floodCm * 2)),
  };
}

export async function getWatershed(req, res) {
  const [{ count, error }, watershedSetting] = await Promise.all([
    supabase.from('sensors').select('id', { count: 'exact', head: true }),
    getSetting('watershed'),
  ]);

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not load watershed summary' });
  }

  res.json({
    name: watershedSetting?.name || DEFAULT_WATERSHED_NAME,
    sensorCount: count ?? 0,
  });
}

export async function listSensors(req, res) {
  const [{ data: sensors, error }, offlineAfterMin] = await Promise.all([
    supabase
      .from('sensors')
      .select('id, name, latitude, longitude, flood_cm, status, last_seen_at')
      .order('id'),
    getOfflineAfterMin(),
  ]);

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not load sensors' });
  }

  const result = await Promise.all(
    sensors.map(async (s) => {
      const recent = await getRecentReadingsForSensor(s.id, 2);
      return formatAdminSensor(s, recent, offlineAfterMin);
    })
  );

  res.json(result);
}

export async function createSensor(req, res) {
  const parsed = validateSensorPayload(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  const thresholds = buildThresholdsForCreate(parsed.floodCm);
  const deviceKeyHash = sha256Hex(crypto.randomBytes(24).toString('hex'));

  const { data: created, error } = await supabase
    .from('sensors')
    .insert({
      name: parsed.name,
      location_name: parsed.locationName,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      ...thresholds,
      device_key_hash: deviceKeyHash,
      status: 'offline',
    })
    .select('id, name, latitude, longitude, flood_cm, status, last_seen_at')
    .single();

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not create sensor' });
  }

  const offlineAfterMin = await getOfflineAfterMin();
  res.status(201).json(formatAdminSensor(created, [], offlineAfterMin));
}

export async function updateSensor(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid sensor id' });
  }

  const parsed = validateSensorPayload(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  const { data: existing, error: fetchError } = await supabase
    .from('sensors')
    .select('id, advisory_cm, warning_cm, mounting_height_cm')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    console.error(fetchError);
    return res.status(500).json({ message: 'Could not load sensor' });
  }
  if (!existing) return res.status(404).json({ message: 'Sensor not found' });

  const thresholds = buildThresholdsForUpdate(existing, parsed.floodCm);

  const { data: updated, error } = await supabase
    .from('sensors')
    .update({
      name: parsed.name,
      location_name: parsed.locationName,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      ...thresholds,
    })
    .eq('id', id)
    .select('id, name, latitude, longitude, flood_cm, status, last_seen_at')
    .single();

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not update sensor' });
  }

  const [recent, offlineAfterMin] = await Promise.all([
    getRecentReadingsForSensor(id, 2),
    getOfflineAfterMin(),
  ]);
  res.json(formatAdminSensor(updated, recent, offlineAfterMin));
}

export async function deleteSensor(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid sensor id' });
  }

  const { data, error } = await supabase
    .from('sensors')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not delete sensor' });
  }
  if (!data) return res.status(404).json({ message: 'Sensor not found' });

  res.status(204).send();
}

export async function getSensorReadings(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid sensor id' });
  }

  const { data, error } = await getSensorReadingsSince(id, req.query.hours);

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not load readings' });
  }

  res.json(
    data.map((r) => ({
      timestamp: r.recorded_at,
      depthCm: Number(r.water_level_cm),
    }))
  );
}

export async function getApiConfig(req, res) {
  const [configSetting, keySetting] = await Promise.all([
    getSetting('api_config'),
    getSetting('api_key'),
  ]);

  const defaultIngestUrl = `${req.protocol}://${req.get('host')}/api/readings`;

  res.json({
    ingestUrl: configSetting?.ingestUrl || defaultIngestUrl,
    pollIntervalSec: Number(configSetting?.pollIntervalSec) || DEFAULT_POLL_INTERVAL_SEC,
    offlineAfterMin: Number(configSetting?.offlineAfterMin) || 10,
    apiKeyMasked: keySetting?.masked || 'Not generated yet',
  });
}

export async function updateApiConfig(req, res) {
  const ingestUrlRaw = typeof req.body?.ingestUrl === 'string' ? req.body.ingestUrl.trim() : '';
  const pollIntervalSec = Number(req.body?.pollIntervalSec);
  const offlineAfterMin = Number(req.body?.offlineAfterMin);

  try {
    new URL(ingestUrlRaw);
  } catch {
    return res.status(400).json({ message: 'Data ingestion URL must be a valid URL' });
  }

  if (!Number.isFinite(pollIntervalSec) || pollIntervalSec < 5) {
    return res.status(400).json({ message: 'Refresh interval must be at least 5 seconds' });
  }
  if (!Number.isFinite(offlineAfterMin) || offlineAfterMin < 1) {
    return res.status(400).json({ message: 'Offline threshold must be at least 1 minute' });
  }

  const value = {
    ingestUrl: ingestUrlRaw,
    pollIntervalSec: Math.round(pollIntervalSec),
    offlineAfterMin: Math.round(offlineAfterMin),
  };

  const error = await upsertSetting('api_config', value);
  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not save API configuration' });
  }

  const keySetting = await getSetting('api_key');
  res.json({
    ...value,
    apiKeyMasked: keySetting?.masked || 'Not generated yet',
  });
}

export async function regenerateApiKey(req, res) {
  const apiKey = `fg_${crypto.randomBytes(24).toString('hex')}`;
  const masked = maskSecret(apiKey);

  const error = await upsertSetting('api_key', {
    hash: sha256Hex(apiKey),
    masked,
  });

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not regenerate API key' });
  }

  res.json({ apiKey, apiKeyMasked: masked });
}

export async function getLogs(req, res) {
  const levelFilter = typeof req.query.level === 'string' ? req.query.level.toLowerCase() : null;
  if (levelFilter && !['info', 'warning', 'error'].includes(levelFilter)) {
    return res.status(400).json({ message: 'Invalid log level filter' });
  }

  const [{ data: events, error: eventsError }, { data: sensors, error: sensorsError }, offlineAfterMin] =
    await Promise.all([
      supabase
        .from('flood_events')
        .select('id, sensor_id, severity, peak_level_cm, started_at, ended_at')
        .order('started_at', { ascending: false })
        .limit(100),
      supabase
        .from('sensors')
        .select('id, name, status, last_seen_at, created_at')
        .order('id'),
      getOfflineAfterMin(),
    ]);

  if (eventsError || sensorsError) {
    console.error(eventsError || sensorsError);
    return res.status(500).json({ message: 'Could not load logs' });
  }

  const sensorById = new Map((sensors ?? []).map((s) => [s.id, s]));
  const logs = [];

  for (const ev of events ?? []) {
    const sensor = sensorById.get(ev.sensor_id);
    const source = sensor ? `${sensor.name} (${formatSensorCode(sensor.id)})` : `Sensor #${ev.sensor_id}`;
    const level =
      ev.severity === 'flooded' ? 'error' : ev.severity === 'warning' ? 'warning' : 'info';

    logs.push({
      id: `event-start-${ev.id}`,
      timestamp: ev.started_at,
      level,
      source,
      message: `${ev.severity[0].toUpperCase() + ev.severity.slice(1)} level detected (peak ${Number(ev.peak_level_cm)} cm)`,
    });

    if (ev.ended_at) {
      logs.push({
        id: `event-end-${ev.id}`,
        timestamp: ev.ended_at,
        level: 'info',
        source,
        message: 'Water level returned to normal',
      });
    }
  }

  for (const sensor of sensors ?? []) {
    const source = `${sensor.name} (${formatSensorCode(sensor.id)})`;
    const online = minutesAgo(sensor.last_seen_at) <= offlineAfterMin;

    if (!sensor.last_seen_at) {
      logs.push({
        id: `sensor-never-${sensor.id}`,
        timestamp: sensor.created_at,
        level: 'warning',
        source,
        message: 'Sensor registered — awaiting first reading',
      });
    } else if (!online) {
      logs.push({
        id: `sensor-offline-${sensor.id}`,
        timestamp: sensor.last_seen_at,
        level: 'warning',
        source,
        message: `Device offline — no readings for over ${offlineAfterMin} min`,
      });
    } else {
      logs.push({
        id: `sensor-online-${sensor.id}`,
        timestamp: sensor.last_seen_at,
        level: 'info',
        source,
        message: 'Device reporting normally',
      });
    }
  }

  const filtered = levelFilter ? logs.filter((entry) => entry.level === levelFilter) : logs;
  filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  res.json(filtered.slice(0, 200));
}
