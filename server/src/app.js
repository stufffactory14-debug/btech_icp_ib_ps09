import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.routes.js';
import startupRoutes from './routes/startup.routes.js';
import eventRoutes from './routes/event.routes.js';
import pitchRoutes from './routes/pitch.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();
const uploadsDirectory = fileURLToPath(new URL('../uploads/', import.meta.url));

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadsDirectory));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } }
});
app.use('/api/v1/auth', authLimiter);

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'OK', timestamp: new Date().toISOString() }
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/startups', startupRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/pitches', pitchRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' }
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const isMulterError = err.name === 'MulterError';
  const status = isMulterError ? 400 : err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: {
      code: isMulterError ? 'VALIDATION_ERROR' : err.code || 'INTERNAL_ERROR',
      message: isMulterError && err.code === 'LIMIT_FILE_SIZE'
        ? 'Pitch deck must not exceed 15 MB'
        : err.message || 'Something went wrong',
      ...(err.details ? { details: err.details } : {})
    }
  });
});

export default app;
