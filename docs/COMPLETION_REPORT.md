# Completion report: paper requirements vs implementation

Status as of December 2026. "Existing" means it was already in the 40% codebase; "Added" means it was built or fixed in this round.

## 1. Paper objectives (Section IV)

| # | Objective in the paper | Where it lives | Status |
|---|---|---|---|
| 1 | Users list skills they can teach and want to learn, collated for discovery | Teach: Dashboard + SkillForm (existing). Learn goals + availability: `routes/app/ProfileSettings.tsx` (added). Discovery/browse: `routes/app/FindTeachers.tsx` "Browse all skills", `GET /api/match/discover` (added) | Done |
| 2 | Non-monetary points: earn by teaching, spend by learning | Ledger + escrow `modules/credits/*` (existing). Onboarding grant, anti-hoarding cap, anti free-riding ratio `modules/credits/policy.service.ts` (added) | Done |
| 3 | Semantic matching of skill descriptions | Embeddings via AI service, pgvector cosine search, `modules/match/match.service.ts` (added) | Done |
| 4 | Fair dissemination: filter on skill, credibility, availability, then re-rank so popular users do not dominate | Filters + weighted score + fairness re-rank, `modules/match/match.algorithm.ts` (added) | Done |

## 2. Methodology (Section V)

| Paper section | Implementation |
|---|---|
| 5.1 Four-layer architecture | Presentation (`apps/web`), logic (`apps/api` modules), data (PostgreSQL + Prisma), matching layer (`apps/ai` + `modules/match`). |
| 5.2 Initial credit allocation | `CREDIT_POLICY.ONBOARDING_GRANT = 5` used at registration. |
| 5.2 Limits on excess funds (hoarding) | `CREDIT_POLICY.MAX_BALANCE = 60`. A teacher who would exceed it cannot accept a request (HTTP 409) and is hidden from matches until they spend credits. |
| 5.2 Minimum tutor-to-learner ratio (leechers) | After 3 learning sessions a member needs taught/learned >= 0.34 to request more (HTTP 403 with a clear message). Shown on Profile Settings. |
| 5.3 NLP candidate generation | Query text (free text, saved learning goal, or skill description) is embedded with all-MiniLM-L6-v2; top 100 listings by cosine similarity form the pool. Free-text search keeps a relevance band (>= 65% of best similarity). |
| 5.4 Rule-based filters | Skill-level compatibility (teacher proficiency >= learner target), credit-balance validation, weekly availability overlap (time-zone aware), plus trust threshold, 30-day pair cap and teacher credit cap. Each removal is counted and shown in the UI. |
| 5.4 Weighted re-ranking with fair exposure | Score = 0.45 sim + 0.30 trust + 0.15 availability + 0.10 level fit; divided by 1 + 0.35 ln(1 + sessions7d + impressions7d/20); then a prefix-constrained top-k reserves >= 30% of slots for new teachers when they qualify. Every shown result is logged as a `MatchImpression`. |
| 5.5 Anonymous feedback feeding reputation and matching | Reviews with bound anonymity and trust recompute (existing). Trust is now 30% of the match score, closing the loop. The reviewed user gets an anonymous notification. |
| 5.6 Workflow: register, list, discover, candidates, filter/re-rank, schedule, credits, feedback | All steps are reachable in the UI. Scheduling: the request modal pre-fills the next shared availability slot. |
| 5.7 Socket.IO real-time layer | Live chat per session (`modules/chat`, `components/chat/SessionChat.tsx`) with presence and typing indicator, persisted notifications pushed live (`modules/notifications`). |

## 3. What was added or fixed in this round

**New backend**
- `modules/match`: full hybrid pipeline (`GET /api/match`), discovery (`GET /api/match/discover`), admin exposure metrics (`GET /api/match/exposure`, also in `/api/admin/analytics`).
- `modules/chat`: `GET/POST /api/sessions/:id/messages` and Socket.IO `chat:send`, `chat:typing`, `session:presence`. Only participants (or admins) can read or join a session room.
- `modules/notifications`: `GET /api/notifications`, `PATCH /:id/read`, `PATCH /read-all`, `DELETE /`. Notifications are created for session requests, every session state change, chat messages when the peer is not in the room, and new reviews.
- `modules/credits/policy.service.ts` + `GET /api/credits/policy`.
- Listings and learning goals are embedded in the background when created or edited; `DELETE /api/skills/wants/:id`, `GET /api/skills/availability`.
- New tables: `Message`, `Notification`, `MatchImpression`.
- `prisma/seed-demo.ts`: 40 demo teachers across 14 skills with varied trust, popularity and availability.

**New frontend**
- Find Teachers page (smart match + browse), match cards with score breakdown, pipeline panel, request-session modal.
- Profile Settings page (profile, learning goals, weekly availability editor, barter rules).
- Session chat (modal in My Sessions and a "Peer Chat" tab in the live room).
- Persisted notification centre with deep links; session action errors are now shown instead of failing silently.
- Dashboard shows real availability; admin console shows exposure fairness; `/admin/disputes` and `/settings` links now work.

**Evaluation (C5)**
- `apps/ai/app/evaluation/harness.py` replaces the hard-coded numbers in `/evaluate/run` with a real benchmark: 500 users, 60 skills in 8 categories, 40 colluding and 30 fake-credential accounts, about 1,500 ground-truth compatible pairs, B1 to B4 plus a no-fairness ablation, 5 seeds.

**Bugs fixed in the existing code**
- Accepting a session always failed (`REQUESTED -> SCHEDULED` was not an allowed transition), so no session could ever be scheduled.
- The AI service crashed on start: `routers/tutor.py` used f-strings containing TypeScript braces and nested triple quotes.
- `pydantic-settings` was missing from `apps/ai/requirements.txt`.
- The AI fallback embedder used Python's salted `hash()`, giving different vectors on every restart.
- "Session accepted" events were attributed to the learner, so the wrong person was notified.
- No screen in the web app could request a session (the API existed but nothing called it).

## 4. Evaluation results (offline run)

Produced by `npm run evaluate` in this environment, which could not download MiniLM, so the semantic layer used the offline ESA fallback. Re-run on a machine with internet access to report MiniLM numbers.

| System | P@5 | NDCG@10 | Acceptance | Completion | Exposure Gini |
|---|---|---|---|---|---|
| B1 TF-IDF keyword | 0.087 | 0.143 | 15.7% | 9.1% | 0.844 |
| B2 Embeddings only (base paper) | 0.370 | 0.625 | 45.7% | 29.0% | 0.294 |
| B3 Embeddings + filters | 0.494 | 0.827 | 84.1% | 55.2% | 0.399 |
| B4 Full pipeline, no fairness | 0.445 | 0.779 | 89.5% | 63.8% | 0.432 |
| B4 Full pipeline (proposed) | 0.444 | 0.778 | 89.2% | 64.4% | 0.433 |

Collusion detection precision 0.87, recall 0.71. Fake-credential block rate 87.8%.

How to read it honestly in the report:
- Semantic matching (B2) is about 4x better than keyword search (B1) on P@5, which supports Objective 3.
- The hard filters (B3) are the biggest single gain in bookable matches and completion.
- The full pipeline (B4) gives the best simulated completion (64.4% vs 29.0% for B2) because trust and collusion filtering keep low-quality teachers out, at a small cost in P@5/NDCG versus B3.
- In this synthetic population the fairness stage changes little (new teachers already fill about 70% of results), so exposure Gini is not lower for B4 than for B2. State this as a limitation rather than claiming a fairness win; the effect would be larger on a platform where a few teachers have most of the history.

## 5. Not implemented (scope decisions)

| Paper item | Decision |
|---|---|
| Flutter mobile app | Not built. The React app is responsive and usable on phones; a Flutter client would reuse the same REST + Socket.IO API. |
| Firebase auth and sync | Replaced by JWT auth and Socket.IO, as already decided in `SkillSwap_Build_Prompt.md` (the paper's Fig. 1 also shows Node + PostgreSQL + Socket.IO). One auth system and one database keep the credit ledger consistent. |
| Multilingual matching, gamification badges | Listed by the paper as future work. |
| Video calls | The paper lists this as future work; the existing code already embeds Jitsi in the live session room. |
