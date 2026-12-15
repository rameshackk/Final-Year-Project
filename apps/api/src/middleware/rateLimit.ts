import rateLimit from 'express-rate-limit';
import { RATE_LIMIT_CONSTANTS } from '../config/constants.js';

export const authRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONSTANTS.AUTH_WINDOW_MS,
  max: RATE_LIMIT_CONSTANTS.AUTH_MAX,
  message: { error: 'Too many authentication attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const matchRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONSTANTS.MATCH_WINDOW_MS,
  max: RATE_LIMIT_CONSTANTS.MATCH_MAX,
  message: { error: 'Rate limit exceeded for match requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});
