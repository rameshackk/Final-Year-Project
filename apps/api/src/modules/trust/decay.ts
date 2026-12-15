import { TRUST_CONSTANTS } from '../../config/constants.js';

// Decay constant lambda = ln(2) / 180 (half-life = 180 days)
const LAMBDA = Math.LN2 / TRUST_CONSTANTS.DECAY_HALF_LIFE_DAYS;

/**
 * Calculates exponential time decay weight for an event of given age in days:
 *   w = exp(-lambda * ageInDays)
 * 
 * @param eventDate Date of the historical session/rating
 * @param referenceDate Current reference date (defaults to now)
 * @returns Weight in range (0, 1]
 */
export function calculateTimeDecayWeight(
  eventDate: Date | string,
  referenceDate: Date = new Date()
): number {
  const eventTime = new Date(eventDate).getTime();
  const refTime = referenceDate.getTime();
  const ageInDays = Math.max(0, (refTime - eventTime) / (1000 * 60 * 60 * 24));

  return Math.exp(-LAMBDA * ageInDays);
}
