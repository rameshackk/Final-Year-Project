import { PrismaClient, Prisma, LedgerType } from '@prisma/client';
import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { SocketService } from '../../services/socket.service.js';

export class LedgerService {
  /**
   * Append a new LedgerEntry inside an ongoing Prisma transaction.
   * NEVER mutate user.creditBalance directly outside of writing a LedgerEntry.
   */
  static async recordEntry(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      sessionId?: string | null;
      type: LedgerType;
      amount: number; // Signed integer: + for credit gain, - for credit deduction
      memo: string;
    }
  ) {
    const { userId, sessionId, type, amount, memo } = params;

    // Fetch latest user state with row lock / transaction isolation
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, creditBalance: true, status: true },
    });

    if (!user) {
      throw new AppError(404, `User ${userId} not found during ledger transaction`);
    }

    if (user.status === 'FROZEN' && amount < 0) {
      throw new AppError(403, 'Account is FROZEN: Debit transactions are suspended.');
    }

    const currentBalance = user.creditBalance;
    const balanceAfter = currentBalance + amount;

    if (balanceAfter < 0) {
      throw new AppError(
        400,
        `Insufficient credit balance. Required: ${Math.abs(amount)}, Available: ${currentBalance}. Memo: ${memo}`
      );
    }

    // 1. Create append-only ledger entry
    const entry = await tx.ledgerEntry.create({
      data: {
        userId,
        sessionId,
        type,
        amount,
        balanceAfter,
        memo,
      },
    });

    // 2. Sync derived cached credit balance on user
    await tx.user.update({
      where: { id: userId },
      data: { creditBalance: balanceAfter },
    });

    // 3. Emit real-time credit balance event
    try {
      SocketService.emitCreditUpdate({
        userId,
        creditBalance: balanceAfter,
        delta: amount,
        type: String(type),
        memo,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Non-blocking socket broadcast
    }

    return entry;
  }


  /**
   * Get user balance summary and reconstruct from ledger
   */
  static async getUserBalance(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        creditBalance: true,
        status: true,
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    // Active escrow amount currently locked in ongoing learner sessions
    const activeEscrowSessions = await prisma.session.findMany({
      where: {
        learnerId: userId,
        state: {
          in: ['SCHEDULED', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'DISPUTED'],
        },
      },
      select: { creditAmount: true },
    });

    const activeLockedInEscrow = activeEscrowSessions.reduce(
      (acc: number, s: { creditAmount: number }) => acc + s.creditAmount,
      0
    );

    const stats = await prisma.ledgerEntry.groupBy({
      by: ['userId'],
      where: { userId },
      _sum: {
        amount: true,
      },
    });

    const earnedEntries = await prisma.ledgerEntry.findMany({
      where: {
        userId,
        amount: { gt: 0 },
        type: { not: LedgerType.ESCROW_REFUND },
      },
      select: { amount: true },
    });
    const totalEarned = earnedEntries.reduce(
      (acc: number, e: { amount: number }) => acc + e.amount,
      0
    );

    const spentEntries = await prisma.ledgerEntry.findMany({
      where: {
        userId,
        amount: { lt: 0 },
      },
      select: { amount: true },
    });
    const totalSpent = Math.abs(
      spentEntries.reduce((acc: number, e: { amount: number }) => acc + e.amount, 0)
    );

    return {
      userId,
      balance: user.creditBalance,
      availableBalance: user.creditBalance,
      activeLockedInEscrow,
      totalEarned,
      totalSpent,
      reconstructedTotal: stats[0]?._sum.amount ?? 0,
      status: user.status,
    };
  }

  /**
   * Get paginated ledger history for a user
   */
  static async getLedgerHistory(
    userId: string,
    options: { limit?: number; offset?: number; type?: LedgerType } = {}
  ) {
    const { limit = 20, offset = 0, type } = options;

    const where: Prisma.LedgerEntryWhereInput = {
      userId,
      ...(type ? { type } : {}),
    };

    const [entries, total] = await Promise.all([
      prisma.ledgerEntry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.ledgerEntry.count({ where }),
    ]);

    return {
      entries,
      total,
      limit,
      offset,
    };
  }

  /**
   * Recompute & verify user balance integrity against ledger entries
   */
  static async verifyBalanceIntegrity(userId: string) {
    const aggregate = await prisma.ledgerEntry.aggregate({
      where: { userId },
      _sum: { amount: true },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { creditBalance: true },
    });

    const ledgerSum = aggregate._sum.amount ?? 0;
    const isConsistent = user?.creditBalance === ledgerSum;

    return {
      userId,
      userBalance: user?.creditBalance ?? 0,
      ledgerSum,
      isConsistent,
    };
  }
}
