import { supabase } from '../config/db.js';
import { getSetting, sha256Hex } from '../services/floodStatus.service.js';

function extractSensorId(rawCodeOrId) {
  if (rawCodeOrId == null) return null;
  if (Number.isInteger(Number(rawCodeOrId))) return Number(rawCodeOrId);
  const match = String(rawCodeOrId).match(/^SN-(\d+)$/i);
  return match ? Number(match[1]) : null;
}

export async function requireDeviceKey(req, res, next) {
  const rawKey =
    req.headers['x-device-key'] ||
    req.headers['x-api-key'] ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null);

  if (!rawKey) {
    return res.status(401).json({ message: 'Missing device or API key' });
  }

  const keyHash = sha256Hex(String(rawKey).trim());

  // 1. Check per-sensor device key first
  const { data: sensorByKey, error } = await supabase
    .from('sensors')
    .select('*')
    .eq('device_key_hash', keyHash)
    .maybeSingle();

  if (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not verify device key' });
  }

  if (sensorByKey) {
    req.sensor = sensorByKey;
    return next();
  }

  // 2. Fall back to global API key from settings (if sensorId/code is provided)
  const apiKeySetting = await getSetting('api_key');
  if (apiKeySetting?.hash && apiKeySetting.hash === keyHash) {
    const targetId = extractSensorId(req.body?.sensorId ?? req.body?.code);
    if (!targetId) {
      return res.status(400).json({ message: 'sensorId or code is required with global API key' });
    }

    const { data: sensorById, error: sensorErr } = await supabase
      .from('sensors')
      .select('*')
      .eq('id', targetId)
      .maybeSingle();

    if (sensorErr) {
      console.error(sensorErr);
      return res.status(500).json({ message: 'Could not load sensor' });
    }
    if (!sensorById) {
      return res.status(404).json({ message: 'Sensor not found' });
    }

    req.sensor = sensorById;
    return next();
  }

  return res.status(401).json({ message: 'Invalid device or API key' });
}
