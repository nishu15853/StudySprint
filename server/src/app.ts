import MongoStore from 'connect-mongo';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import session from 'express-session';
import helmet from 'helmet';
import { getDatabaseHealth } from './config/database.js';
import type { AppEnv } from './config/env.js';
import { createCsrfProtection } from './middleware/authMiddleware.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { createAuthRouter } from './routes/authRoutes.js';
import {
  createAnalyticsRouter,
  createExaminationRouter,
  createFocusRouter,
  createNoteRouter,
  createPersonalTaskRouter,
} from './routes/productivityRoutes.js';
import { createRoomRouter } from './routes/roomRoutes.js';
import { createSubjectRouter } from './routes/subjectRoutes.js';
import { createUserRouter } from './routes/userRoutes.js';
import { getSessionCookieOptions, SESSION_COOKIE_NAME, SESSION_TTL_MS } from './utils/cookies.js';

export interface CreateAppOptions {
  env: AppEnv;
  mongoUri: string;
  enableRateLimit?: boolean;
}

export function createApp({ env, mongoUri, enableRateLimit }: CreateAppOptions): Express {
  const app = express();
  const isProduction = env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  if (isProduction) {
    app.set('trust proxy', 1);
  }

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  );

  // Restricted CORS for frontend origin only
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origin === env.CLIENT_URL) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // MongoDB-backed session store
  const sessionStore = MongoStore.create({
    mongoUrl: mongoUri,
    collectionName: 'sessions',
    ttl: Math.floor(SESSION_TTL_MS / 1000),
    touchAfter: 24 * 3600,
    stringify: false,
  });

  app.use(
    session({
      name: SESSION_COOKIE_NAME,
      secret: env.SESSION_SECRET,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      proxy: isProduction,
      cookie: getSessionCookieOptions(isProduction),
    }),
  );

  // Health endpoint (public, safe — never exposes credentials or URIs)
  app.get('/api/health', (_req, res) => {
    const db = getDatabaseHealth();
    const ok = db.status === 'connected';
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'degraded',
      service: 'studyos-api',
      database: db,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  // CSRF protection on all state-changing API requests
  app.use('/api', createCsrfProtection(env.CLIENT_URL));

  // Feature routes
  app.use(
    '/api/auth',
    createAuthRouter({ enableRateLimit: enableRateLimit ?? env.NODE_ENV !== 'test' }),
  );
  app.use('/api/users', createUserRouter());
  app.use('/api/subjects', createSubjectRouter());
  app.use(
    '/api/rooms',
    createRoomRouter({ enableRateLimit: enableRateLimit ?? env.NODE_ENV !== 'test' }),
  );
  app.use('/api/tasks', createPersonalTaskRouter());
  app.use('/api/exams', createExaminationRouter());
  app.use('/api/notes', createNoteRouter());
  app.use('/api/focus', createFocusRouter());
  app.use('/api/analytics', createAnalyticsRouter());

  // 404 & centralized error handler
  app.use('/api', notFoundHandler);
  app.use(createErrorHandler(isProduction));

  return app;
}
