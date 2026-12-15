export function cosineSimilarity(v1: number[], v2: number[]): number {
  if (!v1 || !v2 || v1.length === 0 || v2.length === 0) return 0.5;

  const minLen = Math.min(v1.length, v2.length);
  let dot = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (let i = 0; i < minLen; i++) {
    dot += v1[i] * v2[i];
    norm1 += v1[i] * v1[i];
    norm2 += v2[i] * v2[i];
  }

  const denominator = Math.sqrt(norm1) * Math.sqrt(norm2);
  if (denominator === 0) return 0.5;

  const sim = dot / denominator;
  // Clamp between 0 and 1 for positive semantic scoring
  return Math.max(0, Math.min(1, (sim + 1) / 2));
}

export function formatVectorForPg(vector: number[]): string {
  return `[${vector.join(',')}]`;
}
