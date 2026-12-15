import pino from 'pino';
import { ENV } from './env.js';

export const logger = pino({
  level: ENV.isProduction ? 'info' : 'debug',
  transport: ENV.isProduction || process.env.VERCEL
    ? undefined
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
});
