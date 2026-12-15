export interface TrustBreakdown {
  totalScore: number;
  isProvisional: boolean;
  components: {
    verification: {
      tier: number;
      value: number; // V (0.0..1.0)
      weighted: number; // 0.25 * V
    };
    quality: {
      wilsonScore: number; // Q (0.0..1.0)
      rawMeanRating: number;
      effectiveRatingCount: number;
      weighted: number; // 0.30 * Q
    };
    reliability: {
      completionRate: number; // C (0.0..1.0)
      completedSessions: number;
      noShows: number;
      lateCancels: number;
      weighted: number; // 0.20 * C
    };
    volume: {
      experienceScore: number; // R (0.0..1.0)
      weighted: number; // 0.15 * R
    };
    penalties: {
      penaltyScore: number; // P (0.0..1.0)
      upheldDisputes: number;
      fraudFlags: number;
      reports: number;
      weighted: number; // -0.10 * P
    };
  };
  formula: string;
}

export interface TrustEvent {
  id: string;
  userId: string;
  kind: string;
  delta: number;
  scoreAfter: number;
  meta?: Record<string, unknown> | null;
  createdAt: Date | string;
}
