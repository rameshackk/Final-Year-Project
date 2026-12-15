import os
import re
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

router = APIRouter(prefix="/tutor", tags=["Doubt Clearance"])

class TutorQueryRequest(BaseModel):
    skill_name: str
    teacher_name: str = "Expert Mentor"
    proficiency_level: int = 3
    question: str
    mode: Optional[str] = "chat" # 'chat' | 'socratic' | 'practice' | 'analogy' | 'pitfalls'
    conversation_history: Optional[List[Dict[str, str]]] = []

class TutorQueryResponse(BaseModel):
    answer: str
    confidence: float
    is_escalated: bool
    escalation_reason: Optional[str] = None
    follow_up_question: Optional[str] = None
    suggested_actions: Optional[List[str]] = []

# ==============================================================================
# Comprehensive Domain Pedagogical Knowledge Base
# ==============================================================================
def _render(template: str, q: str, skill: str, mode: str) -> str:
    """Fill a knowledge-base template (plain string, so code samples can use braces freely)."""
    return template.replace("@@Q@@", q.strip()).replace("@@SKILL@@", skill).replace("@@MODE@@", str(mode))


KNOWLEDGE_PATTERNS = [
    # 1. React & Modern Web Frontend
    {
        "keywords": ["react", "hook", "useeffect", "usestate", "usememo", "usecallback", "rerender", "closure", "virtual dom", "fiber", "state", "props", "nextjs", "hydration"],
        "domain": "React & Modern Web Architecture",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in React
When addressing **"@@Q@@"**, the key mental model is **declarative reactivity**: React components are pure projections of their state and props into the Virtual DOM.

> **🌟 Real-World Analogy**: Think of a React component as an automated chef preparing a plate from a recipe sheet. Every time an ingredient (state/prop) changes, the chef reads the recipe again from the top and outputs a fresh dish snapshot. React Fiber then compares the new plate with the old one (Reconciliation) and only swaps out the garnishes that actually changed in the real DOM.

---

### 🛠️ Production-Ready TypeScript Example

```tsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';

interface MetricItem {
  id: string;
  name: string;
  value: number;
  category: 'core' | 'network' | 'cache';
}

export function PerformanceMonitor({ 
  threshold = 80, 
  onAlert 
}: { 
  threshold?: number; 
  onAlert?: (msg: string) => void; 
}) {
  const [metrics, setMetrics] = useState<MetricItem[]>([]);
  const [isLive, setIsLive] = useState(true);
  const alertCountRef = useRef(0);

  // 1. Memoized high-cost filtering to prevent redundant re-computations
  const criticalMetrics = useMemo(() => {
    return metrics.filter((m) => m.value > threshold);
  }, [metrics, threshold]);

  // 2. Stable callback reference across renders (prevents downstream effect churn)
  const handleIngest = useCallback((newMetric: MetricItem) => {
    setMetrics((prev) => [...prev.slice(-49), newMetric]); // Keep bounded sliding window of 50
    if (newMetric.value > threshold) {
      alertCountRef.current += 1;
      onAlert?.(`High metric recorded: ${newMetric.name} = ${newMetric.value}`);
    }
  }, [threshold, onAlert]);

  // 3. Resilient event listener with clean teardown
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      handleIngest({
        id: crypto.randomUUID(),
        name: 'CPU_LOAD',
        value: Math.floor(Math.random() * 100),
        category: 'core',
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [isLive, handleIngest]);

  return (
    <div className="p-4 rounded-xl border border-slate-700 bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-sm">Telemetry Stream</h4>
        <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
          Critical: {criticalMetrics.length}
        </span>
      </div>
      <button 
        onClick={() => setIsLive((v) => !v)} 
        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium"
      >
        {isLive ? 'Pause Stream' : 'Resume Stream'}
      </button>
    </div>
  );
}
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Initial Mount**: React executes the component function, binds hook states to Fiber cells in exact registration order, and mounts the DOM node.
2. **Reconciliation Loop**: When `setMetrics` fires, React schedules a re-render. `useMemo` evaluates whether `metrics` or `threshold` references changed; if unchanged, it returns the cached array reference.
3. **Effect Cleanup**: Before running `useEffect` on state change or unmount, React executes the returned cleanup function (`clearInterval`) to prevent memory leaks and zombie timers.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **Stale Closures in Async Callbacks**: Referencing state directly inside `setTimeout` or async handlers without functional state updates (`setCount(c => c + 1)`) captures outdated variables from that render snapshot.
2. **Infinite Re-render Loops**: Initializing unmemoized object/function literals in the component body and adding them to `useEffect` dependency arrays creates a new reference on every single render.
3. **Over-using `useEffect` for Data Derivation**: Never calculate values inside `useEffect` and store them in another `useState`. Calculate them synchronously with `useMemo` or plain variables during render.

---

### 🧠 Interactive Knowledge Check
**Question**: If you pass an empty dependency array `[]` to `useEffect`, but call an external function that references component state, what will happen when that state updates?
""", q, skill, mode)
    },

    # 2. Python, FastAPI & Concurrency
    {
        "keywords": ["fastapi", "python", "async", "await", "pydantic", "gil", "coroutine", "dependency", "uvicorn", "asyncio", "multiprocessing", "thread"],
        "domain": "Python & Asynchronous Backend Architecture",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in Python & FastAPI
Handling **"@@Q@@"** in asynchronous Python relies on the non-blocking **event loop** orchestrated by `asyncio` combined with strict runtime schema validation via **Pydantic V2**.

> **🌟 Real-World Analogy**: Think of a single chef in a short-order kitchen. When the chef puts bread in the toaster (`await`), they don't freeze and stare at the toaster. They turn around immediately to chop vegetables for another customer. When the toaster dings, an event notification pulls them back to plate the toast.

---

### 🛠️ Production-Ready FastAPI & Pydantic V2 Example

```python
from fastapi import FastAPI, Depends, HTTPException, status, Query, BackgroundTasks
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Annotated, List, Optional
import asyncio
import logging

app = FastAPI(title="SkillSwap High-Throughput Service", version="2.0.0")
logger = logging.getLogger("uvicorn")

# 1. Type-Safe Pydantic V2 Schema with Validation
class UserRegistrationPayload(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=60)
    hourly_rate: float = Field(gt=0, le=500.0, description="Rate in platform credits")
    skills: List[str] = Field(min_length=1, max_length=10)

# 2. Asynchronous Resource Dependency Injection
async def get_db_connection():
    # Asynchronous context manager for connection pooling
    connection = {"status": "active", "pool_id": "pool-01"}
    try:
        yield connection
    finally:
        # Guarantee connection returns to pool even if exception raised
        pass

# 3. Non-blocking Async Endpoint
@app.post("/users/register", status_code=status.HTTP_201_CREATED)
async def register_user(
    payload: UserRegistrationPayload,
    db: Annotated[dict, Depends(get_db_connection)],
    background_tasks: BackgroundTasks,
    dry_run: bool = Query(default=False)
):
    if dry_run:
        return {"status": "validated", "payload": payload.model_dump()}

    # Offload I/O tasks to background worker
    async def send_welcome_email(recipient: str):
        await asyncio.sleep(0.05) # Simulated async SMTP dispatch
        logger.info(f"Welcome notification sent to {recipient}")

    background_tasks.add_task(send_welcome_email, str(payload.email))

    return {
        "status": "success",
        "data": {
            "user_id": "usr_9984",
            "profile": payload.model_dump(),
            "pool": db["pool_id"]
        }
    }
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Request Intake**: `uvicorn` receives the HTTP connection on the asynchronous event loop (`uvloop`).
2. **Pydantic Deserialization**: The JSON body is parsed and validated in Rust-backed Pydantic core before entering the Python handler.
3. **Dependency Resolution**: FastAPI resolves `Depends(get_db_connection)` concurrently before executing route logic.
4. **Cooperative Multitasking**: When `await` is encountered, the coroutine yields control back to the event loop to process other incoming HTTP sockets.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **CPU-Bound Code in `async def`**: Calling synchronous heavy computations or `time.sleep()` in an `async def` freezes the entire event loop for all requests. Use `asyncio.to_thread(func)` or a separate Celery process.
2. **Mutable Default Arguments**: Defining `def process(items=[])` creates a single shared list across all function invocations. Always default to `None` and initialize inside.
3. **Uncaptured Background Task Exceptions**: Tasks scheduled with `asyncio.create_task` fail silently if an exception occurs unless wrapped in a try/except or attached to a callback.

---

### 🧠 Interactive Knowledge Check
**Question**: Why should you write `def endpoint()` (sync) instead of `async def endpoint()` for endpoints that make blocking calls using the standard `requests` library?
""", q, skill, mode)
    },

    # 3. PostgreSQL, pgvector & Vector Search
    {
        "keywords": ["sql", "postgres", "database", "pgvector", "index", "acid", "transaction", "prisma", "hnsw", "ivfflat", "cosine", "embedding"],
        "domain": "Relational Data Modeling & Vector Search",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in PostgreSQL & pgvector
Solving **"@@Q@@"** in modern data architectures requires pairing **ACID transaction guarantees** with high-dimensional **vector indexing** (HNSW / IVFFlat).

> **🌟 Real-World Analogy**: Think of high-dimensional vector search like locating a book in a library by theme rather than title. Instead of searching row-by-row through millions of books, the **HNSW (Hierarchical Navigable Small World)** graph creates a multi-layered highway network where you jump across broad genres before zeroing in on the closest semantic neighbors in milliseconds.

---

### 🛠️ Production SQL & pgvector Schema Example

```sql
-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Schema with 384-dimensional sentence embeddings
CREATE TABLE IF NOT EXISTS skill_offerings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_name VARCHAR(100) NOT NULL,
    proficiency_level SMALLINT CHECK (proficiency_level BETWEEN 1 AND 5),
    embedding vector(384) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. High-Performance HNSW Vector Index (Cosine Distance)
CREATE INDEX IF NOT EXISTS idx_skill_offerings_vector_hnsw 
ON skill_offerings 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- 4. Fast Top-K Semantic Similarity Search with Metadata Filtering
EXPLAIN ANALYZE
SELECT 
    id,
    skill_name,
    proficiency_level,
    1 - (embedding <=> $1::vector) AS cosine_similarity
FROM skill_offerings
WHERE proficiency_level >= 3
ORDER BY embedding <=> $1::vector ASC
LIMIT 10;
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Vector Normalization**: Vectors are unit-normalized so cosine distance translates directly to $1 - \text{dot\_product}$.
2. **HNSW Multi-Layer Traversal**: Postgres traverses the top graph layer with greedy search, descending layers until it reaches layer 0 to evaluate the closest $K$ candidates.
3. **Transaction Row-Locking**: In concurrent escrow or credit operations, using `SELECT ... FOR UPDATE` prevents race conditions and balance overdrafts.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **Indexing Before Bulk Ingestion**: Creating an HNSW index *before* inserting millions of rows causes massive write amplification. Insert data first, then construct the index.
2. **Missing In-Query LIMIT with Vectors**: Vector index scans require an explicit `LIMIT k` to use index-accelerated nearest-neighbor searches. Without `LIMIT`, Postgres executes a full table sequential scan.
3. **N+1 Query Cascades**: Executing queries in sequential loops rather than batching with `WHERE id = ANY($1)` or Prisma `include`.

---

### 🧠 Interactive Knowledge Check
**Question**: What is the primary difference in speed vs. recall between an `HNSW` index and an `IVFFlat` index in pgvector?
""", q, skill, mode)
    },

    # 4. TypeScript, Advanced Types & Design Patterns
    {
        "keywords": ["typescript", "interface", "generics", "type", "infer", "discriminated union", "narrowing", "utility type", "tsconfig"],
        "domain": "TypeScript & Static Type Engineering",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in TypeScript
When working with **"@@Q@@"**, TypeScript's type system operates on **structural subtyping ("duck typing")** and set theory rather than nominal classes.

> **🌟 Real-World Analogy**: Think of TypeScript types like blueprint inspection templates. TypeScript doesn't care if an object was stamped with a specific class label; it verifies whether the object contains the exact shape, keys, and values required by the blueprint slot.

---

### 🛠️ Production-Ready Advanced TypeScript Example

```typescript
// 1. Discriminated Union for State Modeling
export type AsyncState<T, E = Error> =
  | { status: 'idle'; data: null; error: null }
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: null; error: E };

// 2. Generic API Response Wrapper with Conditional Inference
export type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

// 3. Type-Safe Event Bus with Discriminated Payloads
export interface SystemEvents {
  'session:started': { sessionId: string; timestamp: number };
  'credit:transferred': { fromUserId: string; toUserId: string; amount: number };
  'doubt:escalated': { doubtId: string; reason: string };
}

export class TypedEventEmitter {
  private listeners: Partial<{ [K in keyof SystemEvents]: Array<(data: SystemEvents[K]) => void> }> = {};

  on<K extends keyof SystemEvents>(event: K, handler: (data: SystemEvents[K]) => void): () => void {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event]!.push(handler as any);
    return () => {
      this.listeners[event] = this.listeners[event]!.filter((h) => h !== handler);
    };
  }

  emit<K extends keyof SystemEvents>(event: K, data: SystemEvents[K]): void {
    this.listeners[event]?.forEach((handler) => handler(data as any));
  }
}
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Type Narrowing**: Using `if (state.status === 'success')` tells the compiler's flow analysis engine to refine the type union to only `{ status: 'success'; data: T }`.
2. **Generics Constraints**: Using `<K extends keyof SystemEvents>` ensures callers can only emit known event names with their exactly matched payload shape.
3. **Zero Runtime Overhead**: All types, interfaces, and generic annotations are erased completely during compilation, outputting clean standard JavaScript.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **Overuse of `any`**: Defeats type safety and disables autocomplete across your entire project. Use `unknown` when input is truly arbitrary and narrow with type guards.
2. **Type Assertions (`as SomeType`) without Validation**: Casting blindly with `as` bypasses the compiler's checking. If backend data doesn't match at runtime, it will cause runtime `TypeError: undefined is not a function`.
3. **Not Using `readonly` for Immutable State**: Modifying array states in place (`arr.push()`) causes subtle bugs in reactive systems. Use `ReadonlyArray<T>`.

---

### 🧠 Interactive Knowledge Check
**Question**: What is the difference between `interface` and `type` when it comes to declaration merging?
""", q, skill, mode)
    },

    # 5. Machine Learning, LLMs & AI Engineering
    {
        "keywords": ["ai", "machine learning", "llm", "transformer", "attention", "embedding", "rag", "neural network", "fine tuning", "prompt", "token"],
        "domain": "Machine Learning & AI Engineering",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in Machine Learning & AI
Understanding **"@@Q@@"** in modern AI requires mastering how **dense vector embeddings** and **self-attention mechanisms** capture semantic relationships across high-dimensional latent space.

> **🌟 Real-World Analogy**: Think of a Transformer's self-attention like a round-table conference. When hearing a word like `"bank"`, each word in the sentence looks around the table and calculates attention weights with every other word (`"river"` vs `"deposit"`) to resolve ambiguity in context.

---

### 🛠️ Production Embedding & Cosine Matching Workflow

```python
import numpy as np
from typing import List, Tuple

class SemanticMatchEngine:
    def __init__(self, vector_dim: int = 384):
        self.vector_dim = vector_dim

    def normalize(self, vec: np.ndarray) -> np.ndarray:
        '''Compute unit-length vector for direct dot-product cosine equivalence.'''
        norm = np.linalg.norm(vec)
        if norm == 0:
            return vec
        return vec / norm

    def cosine_similarity(self, vec_a: np.ndarray, vec_b: np.ndarray) -> float:
        '''Calculate cosine similarity: cos(theta) = (A . B) / (||A|| * ||B||)'''
        a_norm = self.normalize(vec_a)
        b_norm = self.normalize(vec_b)
        return float(np.dot(a_norm, b_norm))

    def rank_candidates(
        self, 
        query_vector: np.ndarray, 
        candidate_vectors: List[Tuple[str, np.ndarray]], 
        top_k: int = 5
    ) -> List[Tuple[str, float]]:
        '''Batch matrix dot-product ranking for sub-millisecond retrieval.'''
        q_norm = self.normalize(query_vector)
        results = []
        for candidate_id, vec in candidate_vectors:
            sim = float(np.dot(q_norm, self.normalize(vec)))
            results.append((candidate_id, sim))
        
        # Sort descending by similarity
        return sorted(results, key=lambda x: x[1], reverse=True)[:top_k]
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Tokenization & Embedding**: Text is parsed into BPE/WordPiece tokens and projected into continuous latent space $\mathbb{R}^d$.
2. **Contextual Encoding**: Self-attention layers update token representations based on bidirectional context.
3. **Retrieval-Augmented Generation (RAG)**: The top-K closest documents from vector storage are dynamically injected into the LLM system prompt for grounded, hallucination-free answers.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **Ignoring Vector Normalization**: Calculating dot products without unit-length normalization biases results toward documents with large vector magnitudes rather than true semantic orientation.
2. **Context Window Stuffing**: Dumping hundreds of raw search results into an LLM prompt degrades reasoning quality ("lost in the middle" phenomenon). Rerank candidates with a cross-encoder first.
3. **Hallucination Blindness**: Always ground domain answers with verifiable constraints and escalation pathways for edge cases.

---

### 🧠 Interactive Knowledge Check
**Question**: Why does Cosine Similarity evaluate semantic direction rather than geometric Euclidean distance in high-dimensional text embeddings?
""", q, skill, mode)
    },

    # 6. System Design, Microservices & Distributed Architecture
    {
        "keywords": ["system design", "microservice", "scalability", "cache", "redis", "websocket", "rate limit", "load balancer", "kafka", "mq", "idempotency"],
        "domain": "Distributed Systems & Scalable Architecture",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in System Design
When addressing **"@@Q@@"**, the architectural priority is **decoupling, fault isolation, and deterministic state consistency**.

> **🌟 Real-World Analogy**: Think of a distributed microservice architecture like an airport baggage routing system. Instead of one person carrying luggage from check-in directly to the airplane (monolithic bottleneck), independent conveyor belts and message queues buffer and route each suitcase asynchronously. If one scanner slows down, the upstream queues absorb the spike without bringing down the entire terminal.

---

### 🛠️ Production Distributed Rate Limiter & Idempotency Pattern

```typescript
import { Redis } from 'ioredis';

export class DistributedEscrowGuard {
  private redis: Redis;

  constructor(redisClient: Redis) {
    this.redis = redisClient;
  }

  /**
   * Sliding-Window Log Rate Limiter using atomic Redis pipelining
   */
  async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<{ allowed: boolean; remaining: number }> {
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;
    const redisKey = `ratelimit:${key}`;

    const multi = this.redis.multi();
    multi.zremrangebyscore(redisKey, 0, windowStart); // Remove old requests
    multi.zadd(redisKey, now, `${now}-${Math.random()}`); // Add current
    multi.zcard(redisKey); // Count active in window
    multi.expire(redisKey, windowSeconds);

    const results = await multi.exec();
    const currentCount = (results?.[2]?.[1] as number) || 0;

    return {
      allowed: currentCount <= limit,
      remaining: Math.max(0, limit - currentCount),
    };
  }

  /**
   * Idempotent Transaction Execution to prevent double-spending
   */
  async executeIdempotentTransaction<T>(
    idempotencyKey: string,
    action: () => Promise<T>,
    ttlSeconds = 86400
  ): Promise<T> {
    const lockKey = `idemp:${idempotencyKey}`;
    const acquired = await this.redis.set(lockKey, 'IN_PROGRESS', 'EX', ttlSeconds, 'NX');

    if (!acquired) {
      const cached = await this.redis.get(`${lockKey}:result`);
      if (cached) return JSON.parse(cached);
      throw new Error('Concurrent request with the same idempotency key is already in progress.');
    }

    try {
      const result = await action();
      await this.redis.set(`${lockKey}:result`, JSON.stringify(result), 'EX', ttlSeconds);
      return result;
    } catch (err) {
      await this.redis.del(lockKey); // Release lock on failure
      throw err;
    }
  }
}
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Edge Routing**: Incoming traffic hits an NGINX / Cloudflare load balancer and is distributed across stateless application pods.
2. **Distributed Caching**: Redis buffers hot session state with TTL-based expiration and LRU eviction.
3. **Asynchronous Ledger Transitions**: Financial or credit ledger updates execute within serializable SQL transactions backed by Redis distributed locks to guarantee zero double-spends.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **Cache Stampede (Thundering Herd)**: When a popular cache key expires, thousands of concurrent requests slam the primary database simultaneously. Use probabilistic early expiration or mutex locks.
2. **Non-Idempotent Retry Storms**: If a payment network times out, clients blindly retrying without an `Idempotency-Key` header will charge the customer multiple times.
3. **Synchronous Cascading Failures**: Calling downstream services synchronously without circuit breakers (e.g. Netflix Hystrix pattern) causes one slow microservice to deplete the entire thread pool.

---

### 🧠 Interactive Knowledge Check
**Question**: In the CAP Theorem, why must a distributed system choose between Consistency and Availability during a network Partition?
""", q, skill, mode)
    },

    # 7. DevOps, Docker & Kubernetes
    {
        "keywords": ["kubernetes", "docker", "k8s", "container", "helm", "pod", "ingress", "deployment", "service", "ci/cd", "terraform"],
        "domain": "DevOps & Cloud Infrastructure",
        "generate": lambda q, skill, mode: _render(r"""### 💡 Core Intuition in Kubernetes & DevOps
Managing **"@@Q@@"** in containerized environments revolves around the **declarative desired-state reconciliation loop**.

> **🌟 Real-World Analogy**: Kubernetes acts like an autopilot flight management system. You don't tell the plane which individual flaps to twitch; you declare your target altitude and heading (`replicas: 3`). If turbulence knocks an engine offline (Pod crash), the autopilot immediately compensates and spins up a replacement engine to maintain equilibrium.

---

### 🛠️ Production Multi-Stage Dockerfile & Kubernetes Deployment

```dockerfile
# 1. Multi-Stage Dockerfile for Minimal Attack Surface & 40MB Image Size
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --prefer-offline
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 appuser
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist
COPY --from=builder --chown=appuser:nodejs /app/node_modules ./node_modules
USER appuser
EXPOSE 5000
CMD ["node", "dist/index.js"]
```

```yaml
# 2. Resilient Kubernetes Deployment with Zero-Downtime Rolling Updates
apiVersion: apps/v1
kind: Deployment
metadata:
  name: skillswap-api
  labels:
    app: skillswap-api
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: skillswap-api
  template:
    metadata:
      labels:
        app: skillswap-api
    spec:
      containers:
        - name: api
          image: skillswap/api:v2.1.0
          ports:
            - containerPort: 5000
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
          readinessProbe:
            httpGet:
              path: /health
              port: 5000
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /health
              port: 5000
            initialDelaySeconds: 15
            periodSeconds: 20
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Multi-Stage Build**: Compiles TypeScript in a heavy builder stage, discarding compilers and devDependencies to produce a lightweight non-root production image.
2. **Rolling Deployment**: Kubernetes spins up 1 new Pod (`maxSurge: 1`), waits for the `readinessProbe` to return HTTP 200, then routes traffic and gracefully terminates old Pods.
3. **Health Probing**: The kubelet continuously evaluates liveness; if an unhandled deadlock occurs, it automatically restarts the container.

---

### ⚠️ Common Pitfalls & Anti-Patterns
1. **Running Containers as Root**: Never run production containers as UID 0 (root). Always configure `USER appuser` to prevent container breakout vulnerabilities.
2. **Missing Resource Limits**: Without `limits.memory`, a single memory leak will consume all host RAM, triggering node-wide Linux OOM-killer of unrelated critical pods.
3. **Hardcoding Secrets in Images**: Never bake API keys or database passwords into Docker layers. Always inject them via Kubernetes `Secrets` or HashiCorp Vault.

---

### 🧠 Interactive Knowledge Check
**Question**: What happens if a Pod's `livenessProbe` fails versus when its `readinessProbe` fails?
""", q, skill, mode)
    }
]

def synthesize_generic_pedagogical_answer(question: str, skill_name: str, mode: str) -> str:
    return f"""### 💡 Pedagogical Breakdown: {skill_name}

Regarding your question: **"{question.strip()}"**

In **{skill_name}**, mastering this concept requires understanding both the high-level architecture and practical execution mechanics.

> **🌟 Real-World Mental Model**: Think of this workflow like a modular industrial pipeline. Each component accepts strictly validated inputs, performs deterministic state transitions, and emits clear outputs with observability at every boundary.

---

### 🛠️ Production Architecture & Code Blueprint
```typescript
/**
 * Practical blueprint illustrating {skill_name} execution pattern
 */
export interface ExecutionContext<T = unknown> {{
  id: string;
  topic: string;
  payload: T;
  timestamp: number;
}}

export async function executeConceptWorkflow<TInput, TOutput>(
  context: ExecutionContext<TInput>,
  handler: (input: TInput) => Promise<TOutput>
): Promise<{{ success: boolean; data: TOutput; latencyMs: number }}> {{
  const startTime = performance.now();

  // 1. Strict Input Guardrail
  if (!context || !context.topic) {{
    throw new Error('Invalid execution context: topic is required.');
  }}

  // 2. Safe Execution with Observability
  try {{
    const result = await handler(context.payload);
    const latencyMs = Math.round(performance.now() - startTime);
    return {{ success: true, data: result, latencyMs }};
  }} catch (err) {{
    console.error(`[${{context.topic}}] Workflow execution failure:`, err);
    throw err;
  }}
}}
```

---

### 🔍 Step-by-Step Execution Mechanics
1. **Deconstruct the Requirement**: Break down the problem into inputs, state transformations, and output contracts.
2. **Defensive Error Boundaries**: Always guard against `null`/`undefined`, network timeouts, and asynchronous rejection.
3. **Maintain Observability**: Emit structured logs and typed telemetry for debugging and performance auditing.

---

### ⚠️ Common Pitfalls & Best Practices
- **Avoid Premature Optimization**: Focus on clean readability, separation of concerns, and automated unit test coverage before micro-optimizing.
- **Enforce Immutable State**: Never mutate objects in place; use copy-on-write patterns to avoid subtle race conditions.

---

### 🧠 Interactive Knowledge Check
**Question**: What is the primary failure mode when executing this pattern asynchronously under high concurrent traffic, and how would you mitigate it?
"""

@router.post("/query", response_model=TutorQueryResponse)
async def query_tutor(request: TutorQueryRequest):
    q_lower = request.question.lower().strip()
    skill_lower = request.skill_name.lower().strip()
    mode = request.mode or "chat"

    # 1. Check Safety & Academic Dishonesty Guardrails
    if any(k in q_lower for k in ["exam cheat", "hack database", "steal credit", "bypass escrow", "exploit", "ddos"]):
        return TutorQueryResponse(
            answer="I am programmed strictly to uphold platform safety, security, and academic integrity guidelines. I cannot assist with exploits, academic dishonesty, or policy bypasses.",
            confidence=0.1,
            is_escalated=True,
            escalation_reason="Safety Policy Guardrail Violation",
            follow_up_question="Would you like to ask a conceptual question about software security or authentication best practices instead?",
            suggested_actions=["💡 Explain Auth Security Best Practices", "🛡️ Review Platform Guidelines", "👨‍🏫 Ask Human Teacher"]
        )

    # 2. Check for matching specialized knowledge pattern
    matched_pattern = None
    for pattern in KNOWLEDGE_PATTERNS:
        if any(k in q_lower or k in skill_lower for k in pattern["keywords"]):
            matched_pattern = pattern
            break

    if matched_pattern:
        answer_text = matched_pattern["generate"](request.question, request.skill_name, mode)
        confidence = 0.96
        is_escalated = False
        follow_up = "Does this practical breakdown clarify the mechanics, or would you like to explore an advanced edge case?"
        suggestions = [
            "💡 Explain with an analogy",
            "🛠️ Show production code example",
            "⚠️ Reveal edge cases & pitfalls",
            "📝 Give me a practice challenge",
            "👨‍🏫 Ask my Human Teacher"
        ]
    else:
        answer_text = synthesize_generic_pedagogical_answer(request.question, request.skill_name, mode)
        confidence = 0.90
        is_escalated = False
        follow_up = "Would you like to explore how this applies to production architecture in your current project?"
        suggestions = [
            "💡 Explain with an analogy",
            "🛠️ Provide concrete code example",
            "⚠️ Explain common pitfalls",
            "📝 Give me a practice exercise",
            "👨‍🏫 Escalate to Teacher"
        ]

    return TutorQueryResponse(
        answer=answer_text,
        confidence=confidence,
        is_escalated=is_escalated,
        escalation_reason=None,
        follow_up_question=follow_up,
        suggested_actions=suggestions
    )
