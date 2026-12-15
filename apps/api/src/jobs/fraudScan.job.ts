import { FraudService } from '../modules/admin/fraud.service.js';
import { logger } from '../config/logger.js';

export async function runFraudScanJob() {
  logger.info('Starting periodic fraud & collusion graph detection scan...');

  try {
    const result = await FraudService.runFullScan();
    logger.info(
      {
        flagsCreated: result.flagsCreated,
        pairConcentration: result.pairConcentrationCount,
        cycles: result.cycleCount,
        velocity: result.velocityCount,
        ratingAnomalies: result.ratingAnomalyCount,
        frozenAccounts: result.frozenAccountsCount,
      },
      'Fraud detection scan completed successfully.'
    );
    return result;
  } catch (err) {
    logger.error({ err }, 'Failed during fraud detection scan.');
    throw err;
  }
}

if (process.argv[1]?.includes('fraudScan')) {
  runFraudScanJob()
    .then((res) => {
      console.log('✅ Fraud scan job complete:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Fraud scan job failed:', err);
      process.exit(1);
    });
}
