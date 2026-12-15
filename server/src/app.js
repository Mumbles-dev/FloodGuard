import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import sensorRoutes from './routes/sensor.routes.js';
import readingRoutes from './routes/reading.routes.js';
import alertRoutes from './routes/alert.routes.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.use(cors({ origin: [process.env.CLIENT_URL, process.env.ADMIN_URL].filter(Boolean) }));
app.use(express.json());

app.get('/', (req, res) => res.send('FloodGuard API is running'));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/sensors', sensorRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

export default app;
