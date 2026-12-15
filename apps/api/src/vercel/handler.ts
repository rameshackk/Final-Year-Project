/**
 * Serverless entry for Vercel. Vercel functions cannot keep a Socket.IO server
 * alive, so only the REST API runs here; the web app falls back to polling for
 * chat and notifications. Deploy apps/api with `npm start` (see render.yaml) for
 * full real-time support.
 */
import { createApp } from '../app.js';

const app = createApp();
export default app;
