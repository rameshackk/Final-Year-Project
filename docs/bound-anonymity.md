# Resolving the Anonymity-versus-Accountability Dilemma via Bound Anonymity

**Project:** SkillSwap — Credit-Based Skill Swap Platform with AI-Driven Matching and Trust Verification  
**Module:** Phase 7 — Reputation System & Anonymous Feedback Layer (Contribution C2 & C3)  
**Reference:** Sarabudla et al., *SkillSwap – Peer to Peer Skill Exchange Platform*, IJIRT 12(11), April 2026  

---

## 1. The Conflict in the Base Paper

In the base paper by Sarabudla et al., feedback mechanisms are presented with an unresolved tension:
1. **The Need for Anonymity:** When learners review teachers (or vice versa), open public attribution leads to **retaliation bias**—users inflate ratings to avoid uncomfortable social friction or negative counter-reviews.
2. **The Hazard of Unbounded Anonymity:** Fully anonymous systems enable **malicious Sybil attacks**, untraceable defamation, collusion rings, and review bombing. Because anyone can write a review anonymously, the platform cannot verify whether the reviewer actually took the class or colluded with the teacher.

The base paper notes that ratings should be anonymous but leaves the enforcement and accountability architecture unspecified.

---

## 2. The Bound Anonymity Architecture in SkillSwap

SkillSwap resolves this conflict through **Bound Anonymity**:

```
┌────────────────────────────────────────────────────────┐
│                   Internal Database                    │
│  (Accountable, Verifiable, Collusion-Monitored)         │
│                                                        │
│  Review {                                              │
│    sessionId: "sess_cuid123"                           │
│    authorId:  "usr_verifiedLearner"  ◀── LOCKED DB ROW  │
│    subjectId: "usr_teacherXYZ"                         │
│    rating:    5                                        │
│  }                                                     │
└──────────────────────────┬─────────────────────────────┘
                           │
             Serializer Layer Stripping Boundary
                           │ (authorId permanently removed)
┌──────────────────────────▼─────────────────────────────┐
│                 Public API & Frontend                  │
│               (Psychologically Safe UI)                │
│                                                        │
│  ReviewResponse {                                      │
│    displayAuthor: "Verified Learner"                   │
│    rating: 5                                           │
│    comment: "Clear explanations on React hooks!"       │
│    date: "2026-09-16"                                  │
│  }                                                     │
└────────────────────────────────────────────────────────┘
```

### Core Principles

1. **Transactional Verification Constraint:**  
   A review cannot be submitted in isolation. It requires a completed session in the database (`state === 'COMPLETED'`) with a verified escrow release. Non-participants and bots cannot generate reviews.

2. **Uniqueness per Completed Transaction:**  
   A database-enforced compound index `@@unique([sessionId, authorId])` guarantees that each participant can submit exactly one review per session, eliminating vote multiplication and spam.

3. **Serializer-Level Boundary Enforcement:**  
   The `authorId` is stored in the PostgreSQL database for fraud detection (such as pair concentration and rating velocity audits), but is **strictly stripped by the serialization layer** before any data leaves the API. No API response, public profile, or client hook ever receives the reviewer's ID or metadata.

4. **Closed-Loop Trust Engine Integration:**  
   Ratings directly feed into the Wilson Lower-Bound trust computation ($Q$, $z=1.96$) with 180-day exponential half-life decay ($\lambda = \ln(2)/180$). Authentic ratings mathematically elevate trustworthy teachers while discounting low-sample distortions.

---

## 3. Comparative Advantage

| Criterion | Base Paper (Sarabudla et al.) | SkillSwap Proposed (C2/C7) |
|---|---|---|
| **Author Linkage** | Disconnected / Ambiguous | Bound internally to verified `User` ID |
| **Session Prerequisite** | Unenforced | Mandatory `COMPLETED` session + Escrow lock |
| **Retaliation Protection** | Vulnerable to peer pressure | Guaranteed anonymous on client side |
| **Sybil / Spam Defense** | Weak (anyone can post) | Impassable (requires 1 credit escrow & teaching) |
| **Trust Score Feed** | Raw unweighted mean | Wilson 95% interval + 180-day time decay |
