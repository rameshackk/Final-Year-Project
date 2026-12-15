# SkillSwap: Credit-Based Peer-to-Peer Skill Exchange with Semantic Matching

SkillSwap lets people earn credits by teaching what they know and spend those credits to learn from others. No money is involved. It implements the paper *"Skill-Swap: A Peer-to-Peer Skill Exchange Platform with Semantic Skill Matching and a Credit-Based Barter Economy"* plus five extensions:

1. **C1 Skill competence verification**: quiz or certificate before a skill can be listed.
2. **C2 Wilson lower-bound trust score** with 180-day decay and a provisional floor for new users.
3. **C3 Escrowed credits and collusion detection** (append-only ledger, four graph detectors).
4. **C4 AI doubt clearance** with teacher escalation.
5. **C5 Evaluation harness**: ablation B1 to B4 with real, reproducible numbers.

See [`docs/COMPLETION_REPORT.md`](./docs/COMPLETION_REPORT.md) for a section-by-section map of the paper to the code.

---

## Architecture

| Layer | Folder | Stack |
|---|---|---|
| Web app | `apps/web` | React 18, Vite, TypeScript, Tailwind, TanStack Query, Socket.IO client |
| API | `apps/api` | Node.js, Express, TypeScript, Prisma, PostgreSQL + pgvector, Socket.IO, JWT |
| AI service | `apps/ai` | Python, FastAPI, sentence-transformers (`all-MiniLM-L6-v2`), Claude API, scikit-learn |
| Shared types | `packages/shared-types` | TypeScript types used by web and API |

---

## Quick start (Windows, macOS or Linux)

### 1. Prerequisites
- Node.js 18 or newer
- PostgreSQL 15+ with the **pgvector** extension (Docker, Supabase or Neon all work)
- Python 3.10+ (for the AI service and the evaluation harness)

### 2. Environment
```bash
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
# then set DATABASE_URL, DIRECT_URL, JWT secrets and (optionally) ANTHROPIC_API_KEY
```
Local Postgres with Docker: `docker-compose up -d` (uses the values already in `.env.example`).

### 3. Install, create tables, seed
```bash
npm install
npm run prisma:generate
npm run prisma:push           # creates or updates all tables (incl. the new chat/notification tables)
npm run seed                  # base users + 40 demo teachers for matching demos
```
Already have a database from the earlier version? `npm run prisma:push` adds the three new tables without touching your data. The equivalent SQL is in `apps/api/prisma/sql/2026-12_chat_notifications_impressions.sql` if you prefer to run it by hand (for example in the Supabase SQL editor).

### 4. Run everything
```bash
# terminal 1: AI service (first run downloads the MiniLM model, about 90 MB)
cd apps/ai
python -m venv .venv
.venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000

# terminal 2: API + web
npm run dev
```
Open http://localhost:5173.

Optional, after the AI service is up: `npm run embed:backfill --workspace=apps/api` precomputes vectors for every listing (new listings are embedded automatically).

### Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@skillswap.dev | Admin1234! |
| Learner/teacher | alice@skillswap.dev, bob@skillswap.dev, carol@skillswap.dev | Password123! |
| Demo teachers | e.g. karthik.s@demo.skillswap.dev, arjun.mehta@demo.skillswap.dev | Password123! |

### Suggested demo for a review
1. Log in as Carol, open **Find Teachers**, type *"I want to play songs on an acoustic guitar"*, press **Find matches**.
2. Open **Why this match** to show the score breakdown, fairness factor and the pipeline panel on the right.
3. **Request session**, then log in as the teacher in another browser, accept from **My Sessions** (credits go to escrow) and use **Chat** in real time.
4. Start, end and confirm the session, leave an anonymous review, then show the **Credit Wallet** ledger and the **Admin Console** exposure-fairness card.
5. Run `npm run evaluate` and show `evaluation/results/results.md` and `evaluation/figures/*.png`.

---

## Tests
```bash
npm run typecheck             # web + api
npm run test                  # api unit tests (vitest), 42 tests
cd apps/ai && python -m pytest -q tests   # evaluation harness tests
```

## Evaluation (C5)
```bash
npm run evaluate              # same as: cd apps/ai && python -m app.evaluation.harness
```
Writes `evaluation/results/{ablation.csv, fraud.csv, results.json, results.md}`, `evaluation/datasets/*.csv` and 300 dpi figures in `evaluation/figures/`. It uses MiniLM when `sentence-transformers` is installed; otherwise it falls back to an offline Explicit Semantic Analysis embedder and says so in the results file. Re-run it on your machine so the paper reports MiniLM numbers.

---

## Documentation
- [`docs/COMPLETION_REPORT.md`](./docs/COMPLETION_REPORT.md): what the paper asks for, where it lives in the code, what was added in this round
- [`docs/architecture.md`](./docs/architecture.md): tiers and the matching request path
- [`docs/trust-algorithm.md`](./docs/trust-algorithm.md): Wilson score and decay
- [`docs/bound-anonymity.md`](./docs/bound-anonymity.md): anonymous but accountable reviews
- [`docs/evaluation-protocol.md`](./docs/evaluation-protocol.md): ablation methodology
