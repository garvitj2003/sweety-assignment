import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import readingsRoutes from './routes/readings.js';
import reportsRoutes from './routes/reports.js';
import doctorRoutes from './routes/doctor.js';
import { authenticate } from './middleware/auth.js';
import { triggerReminderCheckNow } from './jobs/reminderJob.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/readings', readingsRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/doctor', doctorRoutes);

  app.post('/api/jobs/reminders/run', authenticate, async (_req, res, next) => {
    try {
      const result = await triggerReminderCheckNow();
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Internal server error.',
    });
  });

  return app;
}

export default createApp();
