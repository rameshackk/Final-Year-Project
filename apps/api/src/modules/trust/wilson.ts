import { TRUST_CONSTANTS } from '../../config/constants.js';

/**
 * Calculates the Wilson Score Lower Bound at 95% confidence (z = 1.96).
 * 
 * Maps 1..5 star ratings to [0, 1] interval:
 *   p = (weightedAvgRating - 1) / 4
 * 
 * Wilson lower bound formula:
 *   Q = (p + z^2 / (2n) - z * sqrt((p(1 - p) + z^2 / (4n)) / n)) / (1 + z^2 / n)
 * 
 * @param weightedAvgRating Average rating on 1..5 scale (decay-weighted)
 * @param effectiveN Total effective number of ratings (decay-weighted)
 * @returns Wilson lower bound Q in range [0, 1]
 */
export function calculateWilsonLowerBound(
  weightedAvgRating: number,
  effectiveN: number,
  z: number = TRUST_CONSTANTS.WILSON_Z_95
): number {
  if (effectiveN <= 0 || isNaN(effectiveN)) {
    return 0.0;
  }

  // Clamp rating between 1 and 5
  const clampedRating = Math.max(1, Math.min(5, weightedAvgRating));
  // Normalize p from [1..5] to [0..1]
  const p = (clampedRating - 1) / 4;

  const zSq = z * z;
  const n = effectiveN;

  const numerator =
    p +
    zSq / (2 * n) -
    z * Math.sqrt((p * (1 - p) + zSq / (4 * n)) / n);

  const denominator = 1 + zSq / n;

  const Q = numerator / denominator;
  return Math.max(0, Math.min(1, Q));
}
