import { prisma } from '../prisma.js';
import { trustService } from '../modules/trust/trust.service.js';
import { logger } from '../config/logger.js';

export async function runTrustRecomputeJob() {
  logger.info('Starting periodic trust recomputation job...');

  const users = await prisma.user.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, email: true },
  });

  let recomputedCount = 0;
  for (const u of users) {
    try {
      await trustService.recomputeTrustScore(u.id);
      recomputedCount++;
    } catch (err) {
      logger.error({ err, userId: u.id }, 'Failed to recompute trust score for user');
    }
  }

  logger.info(`Completed trust recomputation for ${recomputedCount} active users.`);
  return { recomputedCount };
}

if (process.argv[1]?.includes('trustRecompute')) {
  runTrustRecomputeJob()
    .then((res) => {
      console.log('✅ Trust recomputation job complete:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Trust recomputation job failed:', err);
      process.exit(1);
    });
}
