import { describe, it, expect } from 'vitest';
import { cosineSimilarity } from '../utils/vector.js';
import { aiServiceClient } from '../clients/aiService.client.js';

describe('Vector Embeddings & Cosine Similarity Tests', () => {
  it('should compute identical vector cosine similarity as 1.0', () => {
    const vec = [0.1, 0.5, 0.8, -0.3];
    const score = cosineSimilarity(vec, vec);
    expect(score).toBeCloseTo(1.0, 4);
  });

  it('should generate 384-dimensional normalized vectors from text', async () => {
    const text = 'Mastering Kubernetes container orchestration and Helm charts';
    const embedding = await aiServiceClient.embedSingle(text);

    expect(embedding).toHaveLength(384);
    const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    expect(norm).toBeCloseTo(1.0, 1);
  });

  it('should rank semantically overlapping texts higher than unrelated texts', async () => {
    const query = 'I want to deploy Docker containers with Kubernetes';
    const relevantDoc = 'Hands-on Production Kubernetes, Pods & Docker Deployments';
    const unrelatedDoc = 'Watercolor painting on textured canvas paper';

    const qVec = await aiServiceClient.embedSingle(query);
    const relVec = await aiServiceClient.embedSingle(relevantDoc);
    const unrelVec = await aiServiceClient.embedSingle(unrelatedDoc);

    const relSim = cosineSimilarity(qVec, relVec);
    const unrelSim = cosineSimilarity(qVec, unrelVec);

    expect(relSim).toBeGreaterThan(unrelSim);
  });
});
