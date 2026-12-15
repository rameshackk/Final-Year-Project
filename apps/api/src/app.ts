import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import { logger } from './config/logger.js';
import { ENV } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRoutes } from './modules/auth/routes.js';
import { userRoutes } from './modules/users/routes.js';
import { skillRoutes } from './modules/skills/routes.js';
import { verificationRoutes } from './modules/verification/routes.js';
import { adminRoutes } from './modules/admin/routes.js';
import { trustRoutes } from './modules/trust/routes.js';
import { sessionsRouter } from './modules/sessions/sessions.routes.js';
import { creditsRouter } from './modules/credits/credits.routes.js';
import { reviewsRouter } from './modules/reviews/reviews.routes.js';
import { doubtsRouter } from './modules/doubts/doubts.routes.js';
import { matchRouter } from './modules/match/match.routes.js';
import { chatRouter } from './modules/chat/chat.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';

export function createApp(): Express {
  const app = express();
  // Behind Vercel / Render proxies: needed for correct client IPs in rate limiting
  if (process.env.VERCEL || ENV.isProduction) app.set('trust proxy', 1);

  // Security & standard middleware
  app.use(helmet());
  app.use(
    cors({
      origin: [ENV.CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  // Health check
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'skillswap-api',
      environment: ENV.NODE_ENV,
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/skills', skillRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/trust', trustRoutes);
  app.use('/api/sessions/:id/messages', chatRouter);
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/match', matchRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/credits', creditsRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/doubts', doubtsRouter);
  app.use('/api/admin', adminRoutes);

  // Direct spec mapping for GET /api/users/:id/trust
  app.use('/api/users', trustRoutes);

  // Root API info
  app.get('/api', (_req, res) => {
    res.json({
      name: 'SkillSwap API Gateway',
      version: '1.0.0',
      modules: ['auth', 'users', 'skills', 'verification', 'match', 'trust', 'sessions', 'chat', 'credits', 'reviews', 'doubts', 'notifications', 'admin'],
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
