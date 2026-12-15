import { prisma } from '../prisma.js';
import { logger } from '../config/logger.js';
import { EscrowService } from '../modules/credits/escrow.service.js';
import { SessionState } from '@prisma/client';

export class EscrowAutoReleaseJob {
  /**
   * Check for sessions in AWAITING_CONFIRMATION older than 48 hours and auto-release
   */
  static async run() {
    try {
      const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

      const expiredSessions = await prisma.session.findMany({
        where: {
          state: SessionState.AWAITING_CONFIRMATION,
          endedAt: {
            lte: fortyEightHoursAgo,
          },
        },
        select: {
          id: true,
          learnerId: true,
          teacherId: true,
          creditAmount: true,
          endedAt: true,
        },
      });

      if (expiredSessions.length === 0) {
        return { releasedCount: 0 };
      }

      logger.info(`[EscrowAutoRelease] Found ${expiredSessions.length} sessions awaiting auto-release.`);

      let releasedCount = 0;
      for (const session of expiredSessions) {
        try {
          await EscrowService.releaseCredits(session.id, 'SYSTEM_AUTO_RELEASE_48H');
          releasedCount++;
          logger.info(`[EscrowAutoRelease] Auto-released escrow for session ${session.id}`);
        } catch (err) {
          logger.error({ err, sessionId: session.id }, '[EscrowAutoRelease] Failed to auto-release session');
        }
      }

      return { releasedCount };
    } catch (error) {
      logger.error({ error }, '[EscrowAutoRelease] Error executing auto-release job');
      throw error;
    }
  }
}
