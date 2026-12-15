import http from 'http';
import { createApp } from './app.js';
import { ENV } from './config/env.js';
import { logger } from './config/logger.js';
import { SocketService } from './services/socket.service.js';

const app = createApp();
const server = http.createServer(app);

// Attach Realtime Socket.IO server
SocketService.initialize(server);

const PORT = ENV.PORT || 5000;

server.listen(PORT, () => {
  logger.info(`SkillSwap API running at http://localhost:${PORT} in ${ENV.NODE_ENV} mode`);
});

