# SkillSwap — Master Build Specification & Prompt Pack

**Project:** Design and Implementation of a Credit-Based Skill Swap Platform with AI-Driven Matching and Trust Verification
**Team:** Batch 14 — Raghul TG, Ramesh V, Santhosh M · Guide: Dr. T. Karthikeyan
**Base paper:** Sarabudla et al., *SkillSwap – Peer to Peer Skill Exchange Platform*, IJIRT 12(11), April 2026

---

## 0. How to use this document

Do **not** paste this whole file into a coding agent at once. Long single-shot prompts produce shallow, broken code. Instead:

1. Paste **Section 1–8** (the spec) once, as context, with the instruction *"Read this spec. Do not write code yet. Confirm you understand, then wait."*
2. Then issue the **Phase prompts** in Section 12, one at a time, in order.
3. After each phase, run it, fix it, commit it. Only then move to the next phase.

Recommended tool: **Claude Code** (terminal or desktop) in an empty git repo. Cursor also works.

---

## 1. What this project must prove

Your base paper already describes credit-based skill exchange with AI matching. If you build only that, you have re-implemented someone else's paper. The build must make these four things real and measurable, because they are your contribution:

| # | Contribution | Base paper status |
|---|---|---|
| C1 | **Skill competence verification** — a teacher must prove a skill before listing it | Absent — anyone can claim any skill |
| C2 | **Computed trust score feeding match ranking** | Absent — only anonymous ratings, not used in ranking |
| C3 | **Escrowed credits + collusion detection** | Mentioned as "constraints", never specified |
| C4 | **AI doubt-clearance layer with teacher hand-off** | Absent entirely |

Plus **C5: empirical evaluation** against baselines — the base paper has none (it admits this in Section 7.2). This is your easiest publishable win.

Everything in this spec exists to serve those five. Do not let the agent drift into building generic CRUD features that aren't on this list.

---

## 2. Locked tech stack

Pin this. Do not let the agent substitute.

| Layer | Choice | Why |
|---|---|---|
| Web client | React 18 + Vite + TypeScript | Fast, familiar, deployable free |
| Styling | Tailwind CSS + shadcn/ui + Radix | Professional UI without a designer |
| State/data | TanStack Query + Zustand | Server cache vs. UI state, cleanly split |
| API | Node.js + Express + TypeScript | Matches your base paper's own Fig. 1 |
| ORM | Prisma | Typed schema, migrations, good for a report |
| Database | PostgreSQL + **pgvector** extension | Relational integrity for credits + vector search in one DB |
| Realtime | Socket.IO | Chat, notifications, session presence |
| AI service | Python + FastAPI + sentence-transformers | Embeddings, evaluation harness, metrics |
| Embedding model | `all-MiniLM-L6-v2` (384-dim) | Runs on CPU, free, fast |
| LLM (doubt assistant) | Anthropic Claude API | Guardrailed tutor + quiz generation |
| Auth | JWT access + refresh, bcrypt | Standard, explainable to a panel |
| File storage | Cloudinary free tier | Certificates, avatars |
| Deploy | Vercel (web) · Render (api + ai) · Neon (Postgres) | All free tier |

> **Note on your base paper's contradiction:** its text claims Firebase, but Fig. 1 shows Node/Express + PostgreSQL + Socket.IO. Cite this inconsistency in your report as a reason you specified a single coherent architecture. It is a legitimate point in your favour.

**Single-backend fallback:** if three services is too much for your team, drop the Python service and use `@xenova/transformers` inside the Node API to generate embeddings. You lose the clean evaluation harness — so only do this if you're out of time. The Python service is strongly recommended because C5 depends on it.

---

## 3. System architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       PRESENTATION LAYER                        │
│   React SPA (Vite)   ·   Learner UI · Teacher UI · Admin UI     │
│   TanStack Query cache  ·  Socket.IO client  ·  JWT in memory   │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTPS / WSS
┌───────────────────────────▼─────────────────────────────────────┐
│                    API GATEWAY (Express + TS)                   │
│  authMiddleware → rbacMiddleware → rateLimiter → validator(zod) │
└──┬──────────┬──────────┬──────────┬──────────┬──────────┬───────┘
   │          │          │          │          │          │
┌──▼───┐  ┌───▼────┐  ┌──▼─────┐ ┌──▼─────┐ ┌──▼──────┐ ┌─▼──────┐
│Auth &│  │ Skill  │  │ Trust  │ │Session │ │ Credit  │ │ Admin  │
│Profile│  │& Verify│  │ Engine │ │& Match │ │ Ledger  │ │& Fraud │
│Service│  │Service │  │Service │ │Service │ │+ Escrow │ │Service │
└──┬───┘  └───┬────┘  └──┬─────┘ └──┬─────┘ └──┬──────┘ └─┬──────┘
   │          │          │          │          │          │
   └──────────┴──────────┴────┬─────┴──────────┴──────────┘
                              │ Prisma
                 ┌────────────▼─────────────┐
                 │  PostgreSQL + pgvector   │
                 │  users · skills · offers │
                 │  sessions · ledger       │
                 │  reviews · trust_events  │
                 │  embeddings(vector 384)  │
                 └────────────┬─────────────┘
                              │
        ┌─────────────────────▼──────────────────────┐
        │        AI SERVICE (FastAPI, Python)        │
        │  /embed   sentence-transformers            │
        │  /match   candidate gen + rerank           │
        │  /quiz    Claude → skill assessment items  │
        │  /tutor   Claude → guardrailed doubt clear │
        │  /evaluate  P@k, NDCG, baseline compare    │
        └────────────────────────────────────────────┘
```

**Request path for a match (the flow to show in your review):**

```
Learner clicks "Find teachers"
  → API /api/match?skillId=…
  → AI service embeds the learner's "want" text (cached)
  → pgvector: cosine top-100 candidate teachers
  → Hard filters: verified for this skill, trust ≥ threshold,
                  availability overlap, credit balance OK,
                  collusion cap not breached
  → Score: 0.45·similarity + 0.30·trustNorm
           + 0.15·availabilityOverlap + 0.10·levelFit
  → Fairness re-rank: divide by log(1 + sessions_last_7d)
  → Return top 10, each with an explanation object
```

---

## 4. Data model

```prisma
model User {
  id              String   @id @default(cuid())
  email           String   @unique
  passwordHash    String
  name            String
  avatarUrl       String?
  bio             String?
  timezone        String   @default("Asia/Kolkata")
  role            Role     @default(LEARNER)      // LEARNER | ADMIN
  verificationTier Int     @default(0)            // 0..3, see §5.1
  trustScore      Float    @default(0)
  trustUpdatedAt  DateTime?
  isProvisional   Boolean  @default(true)
  creditBalance   Int      @default(0)            // derived cache of ledger
  status          UserStatus @default(ACTIVE)     // ACTIVE|FROZEN|BANNED
  createdAt       DateTime @default(now())

  offers          SkillOffer[]
  wants           SkillWant[]
  availability    AvailabilitySlot[]
  taughtSessions  Session[] @relation("teacher")
  learnedSessions Session[] @relation("learner")
  ledgerEntries   LedgerEntry[]
  trustEvents     TrustEvent[]
  credentials     Credential[]
}

model Skill {
  id          String  @id @default(cuid())
  name        String  @unique
  category    String
  description String
  embedding   Unsupported("vector(384)")?
}

model SkillOffer {
  id            String  @id @default(cuid())
  userId        String
  skillId       String
  headline      String
  description   String                        // free text → embedded
  proficiency   Int                           // 1..5
  creditCost    Int                           // credits per session
  isVerified    Boolean @default(false)       // C1 gate
  verifiedVia   VerifyMethod?                 // QUIZ|CERTIFICATE|ENDORSEMENT
  verifiedAt    DateTime?
  embedding     Unsupported("vector(384)")?
  isActive      Boolean @default(true)
  user          User   @relation(fields: [userId], references: [id])
  @@unique([userId, skillId])
}

model SkillWant {
  id           String @id @default(cuid())
  userId       String
  skillId      String
  description  String
  targetLevel  Int
  embedding    Unsupported("vector(384)")?
  user         User @relation(fields: [userId], references: [id])
}

model AvailabilitySlot {
  id        String @id @default(cuid())
  userId    String
  dayOfWeek Int              // 0..6
  startMin  Int              // minutes from midnight, user's tz
  endMin    Int
  user      User @relation(fields: [userId], references: [id])
}

model Credential {                            // C1 evidence
  id          String  @id @default(cuid())
  userId      String
  skillId     String
  method      VerifyMethod
  fileUrl     String?
  quizScore   Float?
  status      ReviewStatus @default(PENDING)  // PENDING|APPROVED|REJECTED
  reviewedBy  String?
  reviewNote  String?
  createdAt   DateTime @default(now())
  user        User @relation(fields: [userId], references: [id])
}

model Session {
  id             String @id @default(cuid())
  teacherId      String
  learnerId      String
  skillId        String
  state          SessionState @default(REQUESTED)
  scheduledStart DateTime?
  scheduledEnd   DateTime?
  creditAmount   Int
  escrowId       String?                      // C3
  matchScore     Float?                       // store for evaluation
  matchExplain   Json?                        // store for explainability
  startedAt      DateTime?
  endedAt        DateTime?
  confirmedAt    DateTime?
  disputeReason  String?
  teacher        User @relation("teacher", fields: [teacherId], references: [id])
  learner        User @relation("learner", fields: [learnerId], references: [id])
  doubts         Doubt[]
  reviews        Review[]
}

model LedgerEntry {                            // append-only, never UPDATE
  id          String @id @default(cuid())
  userId      String
  sessionId   String?
  type        LedgerType   // ONBOARDING|ESCROW_LOCK|ESCROW_RELEASE|
                           // ESCROW_REFUND|PENALTY|ADJUSTMENT
  amount      Int          // signed
  balanceAfter Int
  memo        String
  createdAt   DateTime @default(now())
  user        User @relation(fields: [userId], references: [id])
  @@index([userId, createdAt])
}

model Review {
  id             String @id @default(cuid())
  sessionId      String
  authorId       String        // stored, NEVER exposed in any API response
  subjectId      String
  rating         Int           // 1..5
  comment        String
  displayAnon    Boolean @default(true)
  createdAt      DateTime @default(now())
  session        Session @relation(fields: [sessionId], references: [id])
  @@unique([sessionId, authorId])
}

model TrustEvent {                              // audit trail for C2
  id         String @id @default(cuid())
  userId     String
  kind       String    // SESSION_COMPLETED|NO_SHOW|DISPUTE_LOST|VERIFIED|FLAGGED
  delta      Float
  scoreAfter Float
  meta       Json?
  createdAt  DateTime @default(now())
  user       User @relation(fields: [userId], references: [id])
}

model Doubt {                                   // C4
  id           String @id @default(cuid())
  sessionId    String?
  userId       String
  skillId      String
  question     String
  aiAnswer     String?
  aiConfidence Float?
  status       DoubtStatus @default(AI_ANSWERED) // AI_ANSWERED|ESCALATED|RESOLVED
  teacherReply String?
  createdAt    DateTime @default(now())
  session      Session? @relation(fields: [sessionId], references: [id])
}

model FraudFlag {                               // C3
  id         String @id @default(cuid())
  kind       String   // PAIR_CONCENTRATION|CYCLE|VELOCITY|RATING_ANOMALY
  severity   Int      // 1..3
  userIds    String[]
  evidence   Json
  status     ReviewStatus @default(PENDING)
  createdAt  DateTime @default(now())
}
```

---

## 5. Algorithm specifications

These are the sections your panel will question. Implement them exactly as written and put each one on a slide.

### 5.1 Verification tiers (C1)

| Tier | Requirement | Contributes |
|---|---|---|
| 0 | Email only | V = 0.00 |
| 1 | Email + phone OTP | V = 0.30 |
| 2 | Tier 1 + certificate/portfolio approved by admin | V = 0.60 |
| 3 | Tier 2 + passed auto-generated skill assessment (≥70%) | V = 1.00 |

**A skill offer cannot go live below Tier 2 for that specific skill.** This is the single line that separates your system from the base paper — verification is per-skill, not per-account.

The assessment is generated by the AI service: Claude produces 10 MCQs at the claimed proficiency level, stored server-side, shuffled per attempt, one retry allowed after 7 days.

### 5.2 Trust score (C2)

```
TrustScore = 100 × clamp( 0.25·V + 0.30·Q + 0.20·C + 0.15·R − 0.10·P , 0, 1 )
```

- **V** — verification tier value from §5.1
- **Q** — rating quality, as a **Wilson lower bound at 95%**, not a raw mean:
  ```
  p  = (weightedAvgRating − 1) / 4        // map 1–5 → 0–1
  n  = effective number of ratings
  Q  = ( p + z²/2n − z·√( (p(1−p) + z²/4n) / n ) ) / (1 + z²/n),  z = 1.96
  ```
  Raw means let a 5.0 from two sessions outrank a 4.6 from forty. Wilson fixes that. Say this out loud in your review — it's a real engineering decision.
- **C** — completion reliability = `completed / (completed + noShows + lateCancels)`
- **R** — experience volume, saturating: `log(1+n) / log(1+25)`, capped at 1
- **P** — penalties = `min(1, 0.3·upheldDisputes + 0.5·fraudFlags + 0.2·reports)`

**Time decay:** each session's contribution to `n` and to the rating average is weighted by `exp(−λ · ageInDays)` with `λ = ln(2)/180` (six-month half-life). Old glory fades.

**Cold start:** a user at Tier 2+ with fewer than 5 completed sessions gets a provisional floor of **40** and a visible "New teacher" badge. This mirrors the base paper's onboarding-credit idea, applied to trust instead of currency.

Recompute on every trust event, write a `TrustEvent` row each time. The audit trail is what makes it defensible.

### 5.3 Matching pipeline

```
Stage 1  CANDIDATE GENERATION
  embed(learner.want.description)  →  pgvector <=> cosine
  → top 100 SkillOffer rows

Stage 2  HARD FILTERS  (drop, don't penalise)
  offer.isVerified = true
  offer.userId ≠ learner.id
  teacher.trustScore ≥ learner.minTrustPreference  (default 40)
  teacher.status = ACTIVE
  availabilityOverlap(teacher, learner) ≥ 1 slot
  learner.creditBalance ≥ offer.creditCost
  pairSessionCount(teacher, learner, last 30d) < 3      ← collusion cap

Stage 3  SCORING
  score = 0.45·similarity
        + 0.30·(trustScore/100)
        + 0.15·overlapRatio
        + 0.10·levelFit
  levelFit = 1 − |teacher.proficiency − (learner.targetLevel + 1)| / 4

Stage 4  FAIRNESS RE-RANK
  final = score / log2(2 + sessionsTaught_last7d)
  Prevents the top 5 teachers absorbing all demand — the base paper
  names this as a goal but gives no formula.

Stage 5  EXPLAINABILITY
  Return with every result:
  { similarityPct, trustScore, overlappingSlots, levelFit, reason:
    "Strong match on your React goal · Trust 78 · 3 shared slots this week" }
```

### 5.4 Credit escrow state machine (C3)

```
REQUESTED ──accept──▶ ACCEPTED ──[LOCK credits]──▶ SCHEDULED
    │                     │                             │
 decline                cancel                       start
    ▼                     ▼                             ▼
DECLINED            CANCELLED ──[REFUND]──▶       IN_PROGRESS
                                                        │ end
                                                        ▼
                                          AWAITING_CONFIRMATION
                                    ┌───────────┼────────────┐
                              confirm        48h timeout   dispute
                                    ▼           ▼            ▼
                              COMPLETED    COMPLETED     DISPUTED
                              [RELEASE]    [RELEASE]         │
                                                       admin resolves
                                                    ┌────────┴────────┐
                                              RESOLVED_TEACHER  RESOLVED_LEARNER
                                                 [RELEASE]         [REFUND]
```

Rules:
- Credits move **only** through `LedgerEntry` rows. Never `UPDATE user.creditBalance` directly; recompute it from the ledger and cache it. Every movement must be reconstructible — that is what "transactional integrity" means in your report.
- Cancel >24h before start: full refund. <24h: 25% penalty to the canceller, rest refunded.
- No-show: full refund + `TrustEvent(NO_SHOW, −)` against the absent party.
- Wrap lock/release/refund in a Prisma `$transaction` with the balance check inside it.

### 5.5 Collusion detection (C3)

Run as a scheduled job (node-cron, every 6 hours):

1. **Pair concentration** — `creditsFrom(X) / totalCreditsEarned > 0.4` with `n ≥ 5` → severity 2
2. **Reciprocity cycle** — directed credit graph; find strongly connected components of size 2–4 where internal flow > 70% of member throughput → severity 3
3. **Velocity** — >6 sessions completed in 24h → severity 1
4. **Rating anomaly** — mutual 5-star where `endedAt − startedAt` < 40% of scheduled duration → severity 2

Severity 1–2 → `FraudFlag` in admin queue. Severity 3 → freeze credits above 20 and notify admin immediately.

> Your panel *will* ask "what stops two friends farming credits?" Have this slide ready.

### 5.6 AI doubt clearance (C4)

This is the feature no comparable paper has. Design it as three cooperating pieces:

**a) In-session doubt panel.** A side panel in the session room. Learner types a question; Claude answers, scoped by a system prompt to the session's skill and topic. It returns a confidence value. Every question is stored as a `Doubt`.

System prompt shape:
```
You are a teaching assistant in a live peer-learning session on {skill}.
The teacher is {teacherName}, teaching at proficiency level {level}.
Answer the learner's question about this topic only.
Explain rather than solve outright — the learner is here to learn.
If the question is outside {skill}, or needs the teacher's own context,
reply exactly: ESCALATE: <one-line reason>.
End with a short check-for-understanding question.
```

**b) Escalation to teacher.** When the model returns `ESCALATE`, or confidence is low, or the learner taps "Ask my teacher", the doubt flips to `ESCALATED` and pushes to the teacher over Socket.IO. The AI never pretends to be the teacher and never silently replaces them.

**c) Pre-session doubt digest.** Before a scheduled session, unresolved doubts for that skill are summarised by Claude into a short agenda and sent to the teacher. *This is genuinely novel* — the AI is not just answering questions, it is shaping what the human teaches. Make it a slide.

Guardrails to implement and to state in your report: topic scoping, no answer stored as authoritative without teacher review, rate limit of 20 questions per session, full logging for the evaluation section.

---

## 6. Full file structure

```
skillswap/
├── README.md
├── docker-compose.yml               # postgres+pgvector for local dev
├── package.json                     # npm workspaces root
├── .env.example
├── .github/workflows/ci.yml
│
├── apps/
│   ├── web/                                    # React + Vite + TS
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── components.json                     # shadcn config
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── App.tsx
│   │       ├── routes/
│   │       │   ├── index.tsx                   # route tree
│   │       │   ├── public/       Landing, Login, Register, About
│   │       │   ├── onboarding/   Step1Skills, Step2Wants,
│   │       │   │                 Step3Availability, Step4Verify
│   │       │   ├── app/          Dashboard, Explore, MatchResults,
│   │       │   │                 TeacherProfile, RequestSession,
│   │       │   │                 SessionRoom, SessionHistory,
│   │       │   │                 Wallet, DoubtCenter, Notifications,
│   │       │   │                 Settings
│   │       │   └── admin/        AdminDashboard, VerificationQueue,
│   │       │                     DisputeQueue, FraudFlags, Users,
│   │       │                     Analytics
│   │       ├── components/
│   │       │   ├── ui/                         # shadcn primitives
│   │       │   ├── trust/     TrustBadge, TrustBreakdown,
│   │       │   │              VerificationTierChip
│   │       │   ├── match/     MatchCard, MatchExplanation,
│   │       │   │              TrustFilterSlider
│   │       │   ├── session/   SessionTimeline, EscrowStatus,
│   │       │   │              DoubtPanel, ConfirmDialog, DisputeForm
│   │       │   ├── credits/   CreditBadge, LedgerTable, EscrowChip
│   │       │   ├── skills/    SkillCard, SkillForm, QuizRunner
│   │       │   └── layout/    AppShell, Sidebar, TopBar, EmptyState
│   │       ├── features/                       # hooks per domain
│   │       │   ├── auth/      useAuth, useSession, authApi
│   │       │   ├── match/     useMatches, matchApi
│   │       │   ├── trust/     useTrust, trustApi
│   │       │   ├── sessions/  useSessions, sessionApi
│   │       │   ├── credits/   useLedger, creditApi
│   │       │   └── doubts/    useDoubts, doubtApi
│   │       ├── lib/           apiClient, socket, format, cn, constants
│   │       ├── stores/        uiStore, notificationStore
│   │       ├── types/         (imports from packages/shared-types)
│   │       └── styles/        globals.css, tokens.css
│   │
│   ├── api/                                    # Express + TS
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── server.ts
│   │       ├── app.ts
│   │       ├── config/        env.ts, constants.ts, logger.ts
│   │       ├── middleware/    auth.ts, rbac.ts, rateLimit.ts,
│   │       │                  validate.ts, errorHandler.ts
│   │       ├── modules/
│   │       │   ├── auth/         controller, service, routes, schema
│   │       │   ├── users/        controller, service, routes
│   │       │   ├── skills/       controller, service, routes
│   │       │   ├── verification/ controller, service, quiz.service
│   │       │   ├── match/        controller, service, ranker.ts,
│   │       │   │                 filters.ts, explain.ts
│   │       │   ├── trust/        controller, trust.service,
│   │       │   │                 wilson.ts, decay.ts
│   │       │   ├── sessions/     controller, service, stateMachine.ts
│   │       │   ├── credits/      controller, ledger.service,
│   │       │   │                 escrow.service
│   │       │   ├── reviews/      controller, service, anonymity.ts
│   │       │   ├── doubts/       controller, service
│   │       │   ├── notifications/ service, socket.handlers.ts
│   │       │   └── admin/        controller, fraud.service,
│   │       │                     dispute.service, analytics.service
│   │       ├── jobs/          trustRecompute.job.ts,
│   │       │                  collusionScan.job.ts,
│   │       │                  escrowAutoRelease.job.ts,
│   │       │                  doubtDigest.job.ts
│   │       ├── clients/       aiService.client.ts, cloudinary.client.ts
│   │       ├── utils/         crypto.ts, time.ts, overlap.ts, errors.ts
│   │       └── tests/         unit/ · integration/
│   │
│   └── ai/                                     # FastAPI, Python
│       ├── requirements.txt
│       ├── Dockerfile
│       └── app/
│           ├── main.py
│           ├── config.py
│           ├── routers/    embed.py, match.py, quiz.py,
│           │               tutor.py, evaluate.py
│           ├── services/   embedder.py, similarity.py,
│           │               claude_client.py, prompt_templates.py,
│           │               guardrails.py
│           ├── evaluation/ harness.py, baselines.py, metrics.py,
│           │               synthetic_data.py, report.py
│           └── tests/
│
├── packages/
│   ├── shared-types/src/    user.ts, session.ts, match.ts,
│   │                        trust.ts, credit.ts, doubt.ts, enums.ts
│   └── config/              eslint, tsconfig, prettier
│
├── evaluation/                        # outputs for your paper
│   ├── datasets/    synthetic_users.json, ground_truth.json
│   ├── results/     precision_at_k.csv, ndcg.csv, ablation.csv
│   └── figures/     *.png
│
└── docs/                              # feeds straight into your report
    ├── architecture.md
    ├── dfd-level0.md · dfd-level1.md
    ├── er-diagram.md
    ├── use-case.md
    ├── sequence-diagrams.md
    ├── api-contract.md
    ├── trust-algorithm.md
    ├── evaluation-protocol.md
    └── base-paper-comparison.md
```

---

## 7. API contract (abridged)

```
POST   /api/auth/register            POST /api/auth/login
POST   /api/auth/refresh             POST /api/auth/logout
POST   /api/auth/verify-phone

GET    /api/users/me                 PATCH /api/users/me
GET    /api/users/:id                       # public profile + trust breakdown
GET    /api/users/:id/trust                 # component-wise breakdown

GET    /api/skills                   POST /api/skills/offers
PATCH  /api/skills/offers/:id        DELETE /api/skills/offers/:id
POST   /api/skills/wants
POST   /api/verification/certificate        # upload → PENDING
GET    /api/verification/quiz/:skillId      # generate assessment
POST   /api/verification/quiz/:skillId/submit

GET    /api/match?skillId=&minTrust=        # returns ranked + explanations
GET    /api/match/explain/:offerId

POST   /api/sessions                        # request
PATCH  /api/sessions/:id/accept             # locks escrow
PATCH  /api/sessions/:id/decline
PATCH  /api/sessions/:id/start
PATCH  /api/sessions/:id/end
PATCH  /api/sessions/:id/confirm            # releases escrow
POST   /api/sessions/:id/dispute
GET    /api/sessions/mine?role=teacher|learner

GET    /api/credits/balance          GET /api/credits/ledger
POST   /api/reviews                         # author never exposed

POST   /api/doubts                          # ask → AI answers
POST   /api/doubts/:id/escalate
POST   /api/doubts/:id/reply                # teacher
GET    /api/doubts/digest/:sessionId        # pre-session agenda

GET    /api/admin/verifications      PATCH /api/admin/verifications/:id
GET    /api/admin/disputes           PATCH /api/admin/disputes/:id
GET    /api/admin/fraud-flags        PATCH /api/admin/fraud-flags/:id
GET    /api/admin/analytics
```

---

## 8. UI design direction

Do not let the agent produce the default purple-gradient SaaS dashboard. Give it this brief verbatim:

**Concept — "the ledger and the classroom."** Two visual registers held together: credits and trust are rendered with the precision of a financial instrument (tabular numerals, hairline rules, exact alignment); learning and sessions are rendered warmly and generously (roomy spacing, human photography, plain sentences). The tension between the two *is* the product.

**Palette**
```
--ink          #16211C   near-black with a green cast, all body text
--paper        #FBFAF7   page background
--slate        #5C6B65   secondary text, borders at 20% alpha
--exchange     #1E6F5C   primary action — deep teal-green, the "swap" colour
--credit       #C9862B   amber, used ONLY for credits and escrow states
--alert        #A6382E   disputes, penalties, frozen states
```
Amber appears nowhere except credit values. That one rule makes the whole app feel designed.

**Type**
- Headings and UI: **Inter Tight** (600/500)
- Body: **Inter** (400), max 72ch line length
- All numbers — credits, trust scores, ratings: `font-variant-numeric: tabular-nums`. Non-negotiable. Numbers that jitter as they update look amateur.

**Layout rules**
- Persistent left sidebar (240px) · content max-width 1180px · 8px spacing scale
- Border radius: 6px on inputs and buttons, 10px on cards, 0 on tables. Not one radius everywhere.
- One shadow token only, used only on overlays. Cards separate by border, not shadow.

**Signature component — the Trust Meter.** Not a star rating. A horizontal segmented bar broken into its five contributing components (V/Q/C/R/P), each segment hoverable to show its own contribution. Clicking opens the full breakdown with the formula. This is the one place to spend visual boldness — it's your contribution made visible, and it's what the panel will photograph.

**Copy rules**
- Buttons say what happens: "Lock 3 credits and request session", not "Submit"
- Empty states direct: "No verified teachers for Kubernetes yet. Lower your trust filter or post it as a wanted skill."
- Errors explain and fix: "Not enough credits — you need 3, you have 1. Teach a session to earn more."

**Accessibility floor:** visible focus rings, 4.5:1 contrast, `prefers-reduced-motion` respected, keyboard-navigable session room, all icon buttons labelled.

---

## 9. Security and non-functional requirements

- bcrypt cost 12; JWT access 15min, refresh 7d in httpOnly cookie
- RBAC middleware on every `/api/admin/*` route — test it, don't assume it
- Zod validation on every request body; never trust client-sent credit amounts
- Rate limits: auth 5/15min, match 30/min, doubts 20/session, uploads 10/hour
- Review author IDs excluded at the serializer layer, not the query layer
- Idempotency keys on all escrow operations
- Helmet, CORS allowlist, no secrets client-side
- Structured logging (pino) with request IDs; Sentry free tier

---

## 10. Evaluation harness (this is your paper's Section VI)

`apps/ai/app/evaluation/` must produce, from a single command:

**Synthetic dataset:** 500 users, 60 skills across 8 categories, realistic free-text descriptions generated by Claude, 1,500 injected ground-truth compatible pairs, 40 seeded colluding accounts, 30 seeded fake-credential accounts.

**Systems compared (ablation):**
| System | Description |
|---|---|
| B1 | TF-IDF keyword search — approximates existing platforms |
| B2 | Embeddings only — approximates your base paper |
| B3 | Embeddings + hard filters |
| **B4** | **Full pipeline: embeddings + filters + trust weighting + fairness** |

**Metrics:** Precision@5, Recall@10, NDCG@10, simulated match acceptance rate, simulated completion rate, Gini coefficient of teacher exposure (fairness), collusion detection precision/recall, fake-credential block rate.

**Expected headline for your report:** *"Trust-weighted ranking (B4) improved simulated session completion from X% to Y% over embedding-only matching (B2) while reducing exposure Gini from A to B."* Even modest numbers beat the base paper, which reports none at all.

Output CSVs to `evaluation/results/` and matplotlib figures to `evaluation/figures/` at 300dpi, ready to paste into the paper.

---

## 11. The kickoff prompt

Paste Sections 1–10 above, then this:

> You are the lead engineer on this project. You have read the specification above.
>
> Constraints, which override any default you would otherwise reach for:
> - Use exactly the stack in Section 2. Do not substitute libraries.
> - Implement the algorithms in Section 5 exactly as specified, including the Wilson lower bound, the decay constant, and the stated weights. If you think a formula is wrong, say so and wait — do not silently change it.
> - Follow the file structure in Section 6 precisely. Create directories even when initially empty, with an index file.
> - The UI must follow Section 8. Do not produce a generic dashboard: no purple gradients, no identical rounded cards everywhere, no shadow on every card, amber reserved strictly for credit values.
> - TypeScript strict mode. No `any`. Zod at every boundary.
> - Every credit movement goes through the ledger inside a transaction. No direct balance mutation, ever.
>
> Working method:
> - Build in the phases listed below, one phase per instruction from me.
> - At the start of each phase, state your plan in under 10 lines, then implement.
> - At the end of each phase, list the files created, the commands to run it, and anything you deliberately stubbed.
> - Write tests for `trust.service`, `escrow.service` and the session state machine. These three are where the marks are.
> - Do not begin the next phase until I say so.
>
> Confirm you understand, then wait for Phase 0.

---

## 12. Phase prompts — issue in this order

**Phase 0 — Foundation.** Monorepo with npm workspaces, three apps, shared-types package, docker-compose with postgres+pgvector, full Prisma schema from Section 4, initial migration, `.env.example`, CI that typechecks and lints. No features yet.

**Phase 1 — Auth and profiles.** Register, login, refresh, logout, bcrypt, JWT, RBAC middleware, `/users/me`, phone OTP stub, four-step onboarding wizard in the UI, AppShell with sidebar. Seed one admin and three test users.

**Phase 2 — Skills and verification (C1).** Skill catalogue, offers, wants, availability slots. Certificate upload to Cloudinary. Admin verification queue. Verification tier computation. Enforce: an offer cannot activate below Tier 2 for that skill.

**Phase 3 — AI service and embeddings.** FastAPI app, sentence-transformers loading `all-MiniLM-L6-v2`, `/embed`, `/match`, pgvector index, Node client, backfill job for existing rows. Verify cosine search returns sane results before moving on.

**Phase 4 — Trust engine (C2).** Implement §5.2 exactly: Wilson lower bound, six-month decay, provisional floor, `TrustEvent` audit trail, recompute job, `GET /users/:id/trust`. Build the **Trust Meter** component. Unit-test the Wilson function against known values.

**Phase 5 — Matching pipeline.** All five stages of §5.3, the trust filter slider in the UI, match cards with explanation objects, persist `matchScore` and `matchExplain` on every session for later evaluation.

**Phase 6 — Sessions, escrow, ledger (C3).** The full state machine from §5.4 as an explicit, testable module. Ledger service, escrow lock/release/refund in transactions, auto-release cron, cancellation policy, dispute submission. Wallet screen with ledger table.

**Phase 7 — Reviews with bound anonymity.** Anonymous display, author bound internally to a verified account, one review per session per author, serializer-level author stripping. Feed ratings into trust. Write the report paragraph explaining how this resolves the anonymity-versus-accountability conflict the base paper leaves open.

**Phase 8 — AI doubt clearance (C4).** Doubt panel in the session room, guardrailed Claude tutor, ESCALATE protocol, Socket.IO push to teacher, teacher reply flow, pre-session doubt digest job, Doubt Center screen.

**Phase 9 — Admin and fraud (C3).** Admin dashboard, verification queue, dispute resolution with ledger effects, all four collusion detectors from §5.5, fraud flag queue, credit freezing, analytics with real charts.

**Phase 10 — Realtime and notifications.** Socket.IO rooms, session presence, in-session chat, notification centre, email via Resend free tier for session reminders.

**Phase 11 — Evaluation harness (C5).** Everything in Section 10. This is the phase that turns a build into a paper.

**Phase 12 — Polish and deploy.** Accessibility pass, loading and empty states, error boundaries, mobile responsive, seed 500 demo users, deploy all three services, README with architecture diagram, `docs/` written up.

---

## 13. Review deliverables checklist

- [ ] Live deployed URL the panel can open on a phone
- [ ] Architecture diagram (Section 3)
- [ ] DFD level 0 and 1, ER diagram, use case, 3 sequence diagrams
- [ ] Trust score formula slide with worked example
- [ ] Escrow state machine slide
- [ ] Collusion detection slide — answers the "two friends" question
- [ ] AI doubt digest slide — your most novel single feature
- [ ] Base paper vs. proposed comparison table
- [ ] Evaluation results: ablation table + 2 figures
- [ ] Base paper cited as reference [1]
- [ ] Literature survey slide (currently missing from your deck)
- [ ] Demo script: 6 minutes, learner journey → teacher journey → admin catching a colluding pair

---

## 14. Honest scope advice

Twelve phases is a full academic year for three people. If you are short on time, build **Phases 0–8 and 11**, and cut Phase 10 down to notifications only. Phases 4, 6 and 11 are the ones carrying your contribution — never cut those to make room for chat features.
