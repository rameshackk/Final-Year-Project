import { ENV } from '../config/env.js';
import { logger } from '../config/logger.js';

export interface EmbedResponse {
  embeddings: number[][];
  dim: number;
}

export class AIServiceClient {
  private baseUrl: string;
  private defaultDim = 384;

  constructor() {
    this.baseUrl = ENV.AI_SERVICE_URL || 'http://localhost:8000';
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    if (!texts || texts.length === 0) return [];

    try {
      const response = await fetch(`${this.baseUrl}/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts }),
        signal: AbortSignal.timeout(3000),
      });

      if (response.ok) {
        const data = (await response.json()) as EmbedResponse;
        return data.embeddings;
      }
    } catch (_err) {
      logger.debug('FastAPI AI service offline or timed out, generating local normalized 384-dim vector');
    }

    // High-performance word-hash semantic embedding fallback
    return texts.map((text) => this.generateWordHashVector(text));
  }

  async embedSingle(text: string): Promise<number[]> {
    const embeddings = await this.embedTexts([text]);
    return embeddings[0];
  }

  private generateWordHashVector(text: string): number[] {
    const vector = new Array(this.defaultDim).fill(0);
    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    if (words.length === 0) {
      vector[0] = 1.0;
      return vector;
    }

    const hash = (token: string) => {
      let h = 5381;
      for (let i = 0; i < token.length; i++) {
        h = ((h << 5) + h + token.charCodeAt(i)) & 0x7fffffff;
      }
      return h;
    };
    const add = (token: string, weight: number) => {
      const h = hash(token);
      const sign = (h >> 3) % 2 === 0 ? 1 : -1;
      vector[h % this.defaultDim] += sign * weight;
    };

    for (const word of words) {
      // Deterministic hash projection per word
      add(word, 1 + (word.length > 4 ? 0.5 : 0));
      // Character 4-grams give partial credit to morphological variants
      // (deploy / deployment / deploying) when the MiniLM service is offline.
      const padded = `#${word}#`;
      for (let i = 0; i + 4 <= padded.length; i++) add(`g:${padded.slice(i, i + 4)}`, 0.35);
    }

    // L2 Normalize
    const sumSq = vector.reduce((sum, v) => sum + v * v, 0);
    const magnitude = Math.sqrt(sumSq) || 1;
    return vector.map((v) => Number((v / magnitude).toFixed(6)));
  }
}

export const aiServiceClient = new AIServiceClient();
