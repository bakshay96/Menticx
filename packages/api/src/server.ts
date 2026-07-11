import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(__dirname, '../../.env'), override: true });
dotenv.config({ path: path.join(__dirname, '../../../.env'), override: true });
dotenv.config({ override: true });

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

import { connectDB } from '@menticx/db';
import { validateEnv } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';

// Routes
import authRouter from './routes/auth';
import tenantRouter from './routes/tenant';
import courseRouter from './routes/courses';
import subjectRouter from './routes/subjects';
import testRouter from './routes/tests';
import videoRouter from './routes/videos';
import orderRouter from './routes/orders';
import queryRouter from './routes/queries';
import liveLectureRouter from './routes/liveLectures';
import progressRouter from './routes/progress';
import adminRouter from './routes/admin';
import webhookRouter from './routes/webhooks';
import batchRouter from './routes/batches';
import teacherRouter from './routes/teachers';

// ── Bootstrap ─────────────────────────────────────────────────
async function bootstrap() {
  // 1. Validate all required env vars at startup
  const env = validateEnv();

  // 2. Connect to MongoDB
  await connectDB(env.MONGODB_URI);

  // 3. Create Express app
  const app = express();

  // ── Security Middleware ─────────────────────────────────────
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS — only allow requests from *.academyos.com and localhost
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true); // allow non-browser (postman etc)
        const allowed =
          origin.endsWith(`.${env.BASE_DOMAIN}`) ||
          origin.includes('localhost') ||
          origin.includes('127.0.0.1');
        if (allowed) return callback(null, true);
        callback(new Error('CORS: Origin not allowed'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  // ── Stripe Webhook (must be raw body BEFORE json parser) ────
  app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }));

  // ── General Middleware ──────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(compression());

  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // ── Global Rate Limiting ────────────────────────────────────
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,  // 15 minutes
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please try again later.' },
  });
  app.use('/api/', globalLimiter);

  // Tighter limit for auth routes
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { success: false, error: 'Too many auth attempts. Try again in 15 minutes.' },
  });
  app.use('/api/auth/', authLimiter);

  // ── Health Check ────────────────────────────────────────────
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', env: env.NODE_ENV, timestamp: new Date().toISOString() });
  });

  // ── API Routes ──────────────────────────────────────────────
  app.use('/api/webhooks', webhookRouter);   // before auth guard
  app.use('/api/auth', authRouter);
  app.use('/api/tenants', tenantRouter);
  app.use('/api/courses', courseRouter);
  app.use('/api/subjects', subjectRouter);
  app.use('/api/tests', testRouter);
  app.use('/api/videos', videoRouter);
  app.use('/api/orders', orderRouter);
  app.use('/api/queries', queryRouter);
  app.use('/api/live-lectures', liveLectureRouter);
  app.use('/api/progress', progressRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/batches', batchRouter);
  app.use('/api/teachers', teacherRouter);

  // ── Error Handling ──────────────────────────────────────────
  app.use(notFound);
  app.use(errorHandler);

  // ── Start Server ────────────────────────────────────────────
  const port = env.PORT || 4000;
  app.listen(port, () => {
    console.log(`🚀 Menticx API running on http://localhost:${port}`);
    console.log(`📦 Environment: ${env.NODE_ENV}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
