import { Router } from 'express';
import { supabase } from '../config/db.js';
import { ADMIN_STATUS_MAP, formatSensorCode } from '../services/floodStatus.service.js';

const router = Router();

router.get('/', async (req, res) => {
  const activeOnly = req.query.active === 'true';

  let query = supabase
    .from('flood_events')
    .select('id, sensor_id, severity, peak_level_cm, rain_mm, started_at, ended_at, sensors(name, location_name)')
    .order('started_at', { ascending: false })
    .limit(50);

  if (activeOnly) query = query.is('ended_at', null);

  const { data, error } = await query;
  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not load alerts' });
  }

  res.json(
    (data ?? []).map((ev) => ({
      id: String(ev.id),
      sensorId: String(ev.sensor_id),
      code: formatSensorCode(ev.sensor_id),
      sensorName: ev.sensors?.name ?? null,
      area: ev.sensors?.location_name ?? null,
      severity: ev.severity,
      status: ADMIN_STATUS_MAP[ev.severity] ?? 'rising',
      peakLevelCm: Number(ev.peak_level_cm),
      rainMm: ev.rain_mm == null ? null : Number(ev.rain_mm),
      startedAt: ev.started_at,
      endedAt: ev.ended_at,
    }))
  );
});

export default router;
