import { prisma } from '../../prisma.js';
import { logger } from '../../config/logger.js';
import { SocketService } from '../../services/socket.service.js';

export type NotificationType = 'SESSION' | 'CREDIT' | 'DOUBT' | 'REVIEW' | 'CHAT' | 'ADMIN';

export interface NotifyInput {
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
}

/**
 * Persisted notification centre. Every notification is stored (so it survives a
 * page refresh or an offline period) and pushed live to the user's Socket.IO room.
 * Failures never block the business action that triggered them.
 */
export class NotificationService {
  static async notify(userId: string, input: NotifyInput) {
    try {
      const n = await prisma.notification.create({
        data: { userId, type: input.type, title: input.title, body: input.body, link: input.link ?? null },
      });
      SocketService.emitToUser(userId, 'notification:new', n);
      return n;
    } catch (err) {
      logger.warn({ err, userId }, 'Failed to persist notification');
      return null;
    }
  }

  static async list(userId: string, limit = 30) {
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: limit }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, unread };
  }

  static async markRead(userId: string, id: string) {
    await prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
    return { success: true };
  }

  static async markAllRead(userId: string) {
    const r = await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
    return { success: true, updated: r.count };
  }

  static async clear(userId: string) {
    const r = await prisma.notification.deleteMany({ where: { userId } });
    return { success: true, deleted: r.count };
  }
}
