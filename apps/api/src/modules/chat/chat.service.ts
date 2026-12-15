import { Role } from '@prisma/client';
import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { SocketService } from '../../services/socket.service.js';
import { NotificationService } from '../notifications/notification.service.js';

export const MAX_MESSAGE_LENGTH = 2000;

/**
 * Paper §5.7: real-time coordination chat between the two members of a session.
 * Messages are persisted in PostgreSQL and fanned out over the Socket.IO
 * `session:<id>` room. Only the learner, the teacher (and admins for dispute
 * review) can read or write a session's chat.
 */
export class ChatService {
  static async assertParticipant(sessionId: string, userId: string, role?: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, teacherId: true, learnerId: true, skill: { select: { name: true } } },
    });
    if (!session) throw new AppError(404, 'Session not found');
    const isParticipant = session.teacherId === userId || session.learnerId === userId;
    if (!isParticipant && role !== Role.ADMIN) {
      throw new AppError(403, 'Only session participants can access this chat.');
    }
    return session;
  }

  static async list(sessionId: string, userId: string, role?: string, limit = 100) {
    await this.assertParticipant(sessionId, userId, role);
    const rows = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    });
    return rows.reverse();
  }

  static async send(sessionId: string, userId: string, rawBody: string, role?: string) {
    const body = (rawBody ?? '').trim();
    if (!body) throw new AppError(400, 'Message cannot be empty');
    if (body.length > MAX_MESSAGE_LENGTH) throw new AppError(400, `Message exceeds ${MAX_MESSAGE_LENGTH} characters`);

    const session = await this.assertParticipant(sessionId, userId, role);
    const message = await prisma.message.create({
      data: { sessionId, senderId: userId, body },
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
    });

    SocketService.emitToSession(sessionId, 'chat:message', message);

    const recipient = session.teacherId === userId ? session.learnerId : session.teacherId;
    if (recipient !== userId && !SocketService.isUserInSessionRoom(recipient, sessionId)) {
      void NotificationService.notify(recipient, {
        type: 'CHAT',
        title: `New message from ${message.sender.name}`,
        body: body.length > 120 ? `${body.slice(0, 117)}...` : body,
        link: `/sessions/${sessionId}/room`,
      });
    }
    return message;
  }
}
