import { Router } from 'express';
import { supabase } from '../config/db.js';
import { requireDeviceKey } from '../middleware/deviceKey.js';
import { classifyWaterLevel, syncFloodEvent } from '../services/floodStatus.service.js';

const router = Router();

router.post('/', requireDeviceKey, async (req, res) => {
  const sensor = req.sensor;
  const distanceRaw = req.body?.distanceCm ?? req.body?.distance_cm;
  const waterRaw = req.body?.waterLevelCm ?? req.body?.depthCm ?? req.body?.water_level_cm;

  const distanceCm = distanceRaw != null ? Number(distanceRaw) : null;
  let waterLevelCm = waterRaw != null ? Number(waterRaw) : null;

  if (waterLevelCm == null && distanceCm != null && Number.isFinite(distanceCm)) {
    waterLevelCm = Math.max(0, Number(sensor.mounting_height_cm) - distanceCm);
  }

  if (waterLevelCm != null && !Number.isFinite(waterLevelCm)) {
    return res.status(400).json({ message: 'Invalid waterLevelCm or distanceCm' });
  }
  if (distanceCm != null && !Number.isFinite(distanceCm)) {
    return res.status(400).json({ message: 'Invalid distanceCm' });
  }
  if (waterLevelCm == null && distanceCm == null) {
    return res.status(400).json({ message: 'waterLevelCm (or distanceCm) is required' });
  }

  let recordedAt = new Date().toISOString();
  if (req.body?.recordedAt != null) {
    const parsedDate = new Date(req.body.recordedAt);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid recordedAt timestamp' });
    }
    recordedAt = parsedDate.toISOString();
  }

  const { data: reading, error: insertError } = await supabase
    .from('readings')
    .insert({
      sensor_id: sensor.id,
      distance_cm: distanceCm,
      water_level_cm: waterLevelCm,
      float_detected: Boolean(req.body?.floatDetected ?? req.body?.float_detected),
      was_offline: Boolean(req.body?.wasOffline ?? req.body?.was_offline),
      recorded_at: recordedAt,
    })
    .select('id, sensor_id, water_level_cm, recorded_at')
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      return res.status(200).json({ duplicate: true, message: 'Reading already recorded' });
    }
    console.error(insertError);
    return res.status(500).json({ message: 'Could not save reading' });
  }

  const nextStatus =
    waterLevelCm == null ? sensor.status : classifyWaterLevel(waterLevelCm, sensor);

  const { error: updateError } = await supabase
    .from('sensors')
    .update({
      status: nextStatus,
      last_seen_at: recordedAt,
    })
    .eq('id', sensor.id);

  if (updateError) {
    console.error(updateError);
    return res.status(500).json({ message: 'Reading saved, but failed to update sensor status' });
  }

  if (waterLevelCm != null) {
    await syncFloodEvent(sensor, nextStatus, waterLevelCm, recordedAt);
  }

  res.status(201).json({
    id: reading.id,
    sensorId: String(reading.sensor_id),
    waterLevelCm: reading.water_level_cm == null ? null : Number(reading.water_level_cm),
    status: nextStatus,
    recordedAt: reading.recorded_at,
  });
});

export default router;
