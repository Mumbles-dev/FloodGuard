import { supabase } from '../config/db.js';
import {
  formatClientSensor,
  getOfflineAfterMin,
  getRecentReadingsForSensor,
  getSensorReadingsSince,
} from '../services/floodStatus.service.js';

export async function getSensors(req, res) {
  const [{ data: sensors, error }, offlineAfterMin] = await Promise.all([
    supabase
      .from('sensors')
      .select(
        'id, name, location_name, latitude, longitude, advisory_cm, flood_cm, flood_area, status, last_seen_at'
      )
      .order('id'),
    getOfflineAfterMin(),
  ]);

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not load sensors' });
  }

  const formatted = await Promise.all(
    sensors.map(async (s) => {
      const recent = await getRecentReadingsForSensor(s.id, 2);
      return formatClientSensor(s, recent, offlineAfterMin);
    })
  );

  const floodedCm = sensors.length
    ? Math.min(...sensors.map((s) => Number(s.flood_cm)))
    : 100;
  const risingCm = sensors.length
    ? Math.min(...sensors.map((s) => Number(s.advisory_cm)))
    : 30;

  res.json({
    sensors: formatted,
    thresholds: {
      floodedCm,
      risingCm,
      offlineAfterMin,
    },
  });
}

export async function getSensorReadings(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid sensor id' });
  }

  const { data, error } = await getSensorReadingsSince(id, req.query.hours ?? 6);

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not load readings' });
  }

  res.json(
    data.map((r) => ({
      recordedAt: r.recorded_at,
      depthCm: Number(r.water_level_cm),
    }))
  );
}
