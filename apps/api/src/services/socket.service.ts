import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AuthUser } from '../middleware/auth.js';
import { Role, SessionState } from '@prisma/client';

export interface AuthenticatedSocket extends Socket {
  user?: AuthUser;
}

export interface RealtimeCreditEvent {
  userId: string;
  creditBalance: number;
  delta: number;
  type: string;
  memo: string;
  timestamp: string;
}

export interface RealtimeSessionEvent {
  sessionId: string;
  state: SessionState;
  updatedBy: string;
  timestamp: string;
  meta?: Record<string, any>;
}

export interface RealtimeDoubtEvent {
  id: string;
  sessionId?: string | null;
  userId: string;
  status: string;
  question: string;
  aiAnswer?: string | null;
  teacherReply?: string | null;
  timestamp: string;
}

export interface RealtimeFraudAlert {
  id: string;
  kind: string;
  severity: number;
  userIds: string[];
  evidence: Record<string, any>;
  timestamp: string;
}

const SESSION_STATE_MESSAGES: Partial<Record<SessionState, { title: string; body: string }>> = {
  SCHEDULED: { title: 'Session accepted', body: 'Your request was accepted and credits are held in escrow.' },
  DECLINED: { title: 'Session declined', body: 'The teacher declined your session request.' },
  CANCELLED: { title: 'Session cancelled', body: 'A session was cancelled and escrow was settled.' },
  IN_PROGRESS: { title: 'Session started', body: 'Your peer has started the session.' },
  AWAITING_CONFIRMATION: { title: 'Please confirm completion', body: 'The session ended. Confirm to release escrow.' },
  COMPLETED: { title: 'Session completed', body: 'Escrow released. Leave anonymous feedback for your peer.' },
  DISPUTED: { title: 'Session disputed', body: 'A dispute was raised and sent to the admin desk.' },
  RESOLVED_TEACHER: { title: 'Dispute resolved', body: 'The dispute was resolved in favour of the teacher.' },
  RESOLVED_LEARNER: { title: 'Dispute resolved', body: 'The dispute was resolved in favour of the learner.' },
};

export class SocketService {
  private static io: SocketIOServer | null = null;

  static initialize(httpServer: HttpServer): SocketIOServer {
    const corsOrigins = ENV.CLIENT_URL ? ENV.CLIENT_URL.split(',') : ['http://localhost:5173'];

    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: corsOrigins,
        credentials: true,
        methods: ['GET', 'POST'],
      },
      pingTimeout: 30000,
      pingInterval: 15000,
    });


    // JWT Handshake Authentication Middleware
    this.io.use((socket: AuthenticatedSocket, next) => {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        // Allow anonymous connection for public ping, but without user room
        return next();
      }

      try {
        const payload = jwt.verify(token, ENV.JWT_ACCESS_SECRET) as AuthUser;
        socket.user = payload;
        next();
      } catch (err) {
        logger.warn({ err }, 'Socket authentication failed: invalid token');
        next(); // Connect without auth context or reject
      }
    });

    this.io.on('connection', (socket: AuthenticatedSocket) => {
      if (socket.user) {
        // Auto-join personal notification room
        socket.join(`user:${socket.user.userId}`);
        logger.info({ userId: socket.user.userId, socketId: socket.id }, 'User connected to socket');

        // If admin, auto-join admin supervision room
        if (socket.user.role === Role.ADMIN) {
          socket.join('admin:events');
          logger.info({ userId: socket.user.userId }, 'Admin joined admin:events socket room');
        }
      }

      // Room management handlers (only participants / admins may join a session room)
      socket.on('session:join', async (sessionId: string) => {
        if (typeof sessionId !== 'string' || !sessionId.trim()) return;
        if (!socket.user) return;
        try {
          const { ChatService } = await import('../modules/chat/chat.service.js');
          await ChatService.assertParticipant(sessionId, socket.user.userId, socket.user.role);
          socket.join(`session:${sessionId}`);
          logger.debug({ socketId: socket.id, sessionId }, 'Socket joined session room');
          this.emitPresence(sessionId);
        } catch {
          socket.emit('session:join_denied', { sessionId });
        }
      });

      socket.on('session:leave', (sessionId: string) => {
        if (typeof sessionId === 'string' && sessionId.trim()) {
          socket.leave(`session:${sessionId}`);
          logger.debug({ socketId: socket.id, sessionId }, 'Socket left session room');
          this.emitPresence(sessionId);
        }
      });

      // Paper §5.7: real-time peer chat inside a session room
      socket.on(
        'chat:send',
        async (payload: { sessionId?: string; body?: string }, ack?: (res: { ok: boolean; error?: string }) => void) => {
          if (!socket.user || !payload?.sessionId) {
            ack?.({ ok: false, error: 'Not authenticated' });
            return;
          }
          try {
            const { ChatService } = await import('../modules/chat/chat.service.js');
            await ChatService.send(payload.sessionId, socket.user.userId, payload.body ?? '', socket.user.role);
            ack?.({ ok: true });
          } catch (err: any) {
            ack?.({ ok: false, error: err?.message ?? 'Failed to send message' });
          }
        }
      );

      socket.on('chat:typing', (payload: { sessionId?: string }) => {
        if (!socket.user || !payload?.sessionId) return;
        if (!socket.rooms.has(`session:${payload.sessionId}`)) return;
        socket.to(`session:${payload.sessionId}`).emit('chat:typing', { userId: socket.user.userId });
      });

      socket.on('disconnecting', () => {
        for (const room of socket.rooms) {
          if (room.startsWith('session:')) {
            const sid = room.slice('session:'.length);
            setTimeout(() => this.emitPresence(sid), 50);
          }
        }
      });

      socket.on('disconnect', (reason) => {
        logger.debug({ socketId: socket.id, reason }, 'Socket disconnected');
      });
    });

    logger.info('Socket.IO real-time communication server initialized');
    return this.io;
  }

  static getIO(): SocketIOServer | null {
    return this.io;
  }

  /** Emit any event to every socket of one user. */
  static emitToUser(userId: string, event: string, payload: unknown) {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, payload);
  }

  /** Emit any event to everyone in a session room. */
  static emitToSession(sessionId: string, event: string, payload: unknown) {
    if (!this.io) return;
    this.io.to(`session:${sessionId}`).emit(event, payload);
  }

  /** Distinct user ids currently connected to a session room. */
  static getSessionPresence(sessionId: string): string[] {
    if (!this.io) return [];
    const room = this.io.sockets.adapter.rooms.get(`session:${sessionId}`);
    if (!room) return [];
    const ids = new Set<string>();
    for (const socketId of room) {
      const s = this.io.sockets.sockets.get(socketId) as AuthenticatedSocket | undefined;
      if (s?.user) ids.add(s.user.userId);
    }
    return [...ids];
  }

  static isUserInSessionRoom(userId: string, sessionId: string): boolean {
    return this.getSessionPresence(sessionId).includes(userId);
  }

  static emitPresence(sessionId: string) {
    this.emitToSession(sessionId, 'session:presence', { sessionId, userIds: this.getSessionPresence(sessionId) });
  }

  /**
   * Broadcast real-time balance change to specific user's active sockets
   */
  static emitCreditUpdate(event: RealtimeCreditEvent) {
    if (!this.io) return;
    this.io.to(`user:${event.userId}`).emit('ledger:credit_updated', event);
  }

  /**
   * Broadcast session state change to session room and participant user rooms
   */
  static emitSessionStateChange(
    sessionId: string,
    participantUserIds: string[],
    event: RealtimeSessionEvent
  ) {
    if (!this.io) return;
    this.io.to(`session:${sessionId}`).emit('session:state_changed', event);

    for (const uid of participantUserIds) {
      this.io.to(`user:${uid}`).emit('session:state_changed', event);
    }

    // Persist a notification for the other participant(s)
    const text = SESSION_STATE_MESSAGES[event.state];
    if (text) {
      void import('../modules/notifications/notification.service.js').then(({ NotificationService }) => {
        for (const uid of participantUserIds) {
          if (uid === event.updatedBy) continue;
          void NotificationService.notify(uid, {
            type: 'SESSION',
            title: text.title,
            body: `${text.body} (session #${sessionId.slice(-6)})`,
            link: '/sessions',
          });
        }
      });
    }
  }

  /**
   * Broadcast doubt event (AI answer, escalation, or teacher clarification)
   */
  static emitDoubtUpdate(sessionId: string | null | undefined, event: RealtimeDoubtEvent) {
    if (!this.io) return;
    if (sessionId) {
      this.io.to(`session:${sessionId}`).emit('doubt:updated', event);
    }
    this.io.to(`user:${event.userId}`).emit('doubt:updated', event);
  }

  /**
   * Broadcast collusion & fraud alert to admin supervisors
   */
  static emitFraudAlert(alert: RealtimeFraudAlert) {
    if (!this.io) return;
    this.io.to('admin:events').emit('admin:fraud_flag_created', alert);
  }
}
