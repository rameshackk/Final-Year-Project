# System Architecture & Flow

## Architectural Overview
SkillSwap implements a 3-tier decoupled architecture:
1. **Client Tier (`apps/web`):** React SPA leveraging TanStack Query for server state cache and Socket.IO for real-time presence.
2. **API Tier (`apps/api`):** Express + TypeScript orchestrating business logic, auth/RBAC, rate-limiting, transactional ledger updates, and cron audit jobs.
3. **AI Tier (`apps/ai`):** FastAPI Python service hosting vector embedding models (`all-MiniLM-L6-v2`), Claude tutor integration, and evaluation suites.

## Request Pipeline: Match Ranking
```
Learner Request
  ├── 1. Embed query want via AI Service
  ├── 2. Retrieve top-100 cosine candidates from pgvector
  ├── 3. Relevance band (free-text only): keep sim >= 0.65 x best sim
  ├── 4. Hard filters: verified offer (C1), trust >= threshold, level fit, credit balance,
  │      weekly availability overlap (time-zone aware), 30-day pair cap, teacher below credit cap
  ├── 5. Score: 0.45*Sim + 0.30*Trust + 0.15*Avail + 0.10*LevelFit
  ├── 6. Fairness: score / (1 + 0.35*ln(1 + sessions7d + impressions7d/20)),
  │      then prefix-constrained top-k with >= 30% new teachers when available
  └── 7. Return Top-10 with explanation + suggested slot, log MatchImpressions

Implementation: apps/api/src/modules/match/match.algorithm.ts (pure, unit-tested)
and match.service.ts (Prisma + pgvector). Endpoint: GET /api/match.
```
