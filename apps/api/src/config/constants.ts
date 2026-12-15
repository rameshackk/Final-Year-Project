export const TRUST_CONSTANTS = {
  WEIGHT_V: 0.25, // Verification
  WEIGHT_Q: 0.30, // Rating quality (Wilson lower bound)
  WEIGHT_C: 0.20, // Completion reliability
  WEIGHT_R: 0.15, // Experience volume
  WEIGHT_P: 0.10, // Penalties
  DECAY_HALF_LIFE_DAYS: 180, // lambda = ln(2) / 180
  PROVISIONAL_FLOOR: 40,
  PROVISIONAL_SESSION_THRESHOLD: 5,
  WILSON_Z_95: 1.96,
};

export const MATCH_CONSTANTS = {
  WEIGHT_SIMILARITY: 0.45,
  WEIGHT_TRUST: 0.30,
  WEIGHT_AVAILABILITY: 0.15,
  WEIGHT_LEVEL_FIT: 0.10,
  COLLUSION_PAIR_CAP_30D: 3,
  DEFAULT_MIN_TRUST: 40,
};

export const RATE_LIMIT_CONSTANTS = {
  AUTH_MAX: 5,
  AUTH_WINDOW_MS: 15 * 60 * 1000, // 15m
  MATCH_MAX: 30,
  MATCH_WINDOW_MS: 60 * 1000,      // 1m
  DOUBTS_PER_SESSION_MAX: 20,
};

/**
 * Paper §5.4 fairness-aware re-ranking.
 * finalScore = rawScore / (1 + EXPOSURE_ALPHA * ln(1 + recentLoad))
 * recentLoad = sessions taught in the last 7 days + impressions in the last 7 days / IMPRESSIONS_PER_SESSION
 * At least NEW_USER_MIN_SHARE of the returned top-k is reserved for under-exposed
 * (provisional / < NEW_USER_SESSION_THRESHOLD completed sessions) teachers, when such candidates passed every filter.
 */
export const FAIRNESS_CONSTANTS = {
  EXPOSURE_ALPHA: 0.35,
  IMPRESSIONS_PER_SESSION: 20,
  NEW_USER_SESSION_THRESHOLD: 5,
  NEW_USER_MIN_SHARE: 0.3,
  WINDOW_DAYS: 7,
  CANDIDATE_POOL_SIZE: 100,
  // Relevance band: in free-text search keep candidates whose similarity is within this
  // share of the best match, so trust/availability cannot lift an off-topic listing.
  SEMANTIC_BAND: 0.65,
  DEFAULT_TOP_K: 10,
};

/**
 * Paper §5.2 credit-based barter economy guard rails.
 * - ONBOARDING_GRANT: cold-start allocation for every new user.
 * - MAX_BALANCE: anti-hoarding cap. A teacher at or above the cap cannot accept
 *   new teaching requests until they spend credits (and is hidden from matches).
 * - Anti free-riding: after FREE_LEARNING_SESSIONS completed learning sessions, a
 *   user must keep taught/learned >= MIN_TEACH_TO_LEARN_RATIO to request more.
 */
export const CREDIT_POLICY = {
  ONBOARDING_GRANT: 5,
  MAX_BALANCE: 60,
  FREE_LEARNING_SESSIONS: 3,
  MIN_TEACH_TO_LEARN_RATIO: 0.34,
};
