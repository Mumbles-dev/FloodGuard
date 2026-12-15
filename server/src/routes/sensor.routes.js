import { Router } from 'express';
import { getSensorReadings, getSensors } from '../controllers/sensor.controller.js';

const router = Router();

router.get('/', getSensors);
router.get('/:id/readings', getSensorReadings);

export default router;
