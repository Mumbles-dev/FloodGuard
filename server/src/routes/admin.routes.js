import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import {
  createSensor,
  deleteSensor,
  getApiConfig,
  getLogs,
  getSensorReadings,
  getWatershed,
  listSensors,
  regenerateApiKey,
  updateApiConfig,
  updateSensor,
} from '../controllers/admin.controller.js';

const router = Router();

router.use(requireAdmin); // every admin route requires the allowed admin

router.get('/watershed', getWatershed);

router.get('/sensors', listSensors);
router.post('/sensors', createSensor);
router.put('/sensors/:id', updateSensor);
router.delete('/sensors/:id', deleteSensor);
router.get('/sensors/:id/readings', getSensorReadings);

router.get('/api-config', getApiConfig);
router.put('/api-config', updateApiConfig);
router.post('/api-config/regenerate-key', regenerateApiKey);

router.get('/logs', getLogs);

export default router;
