"""
SkillSwap evaluation harness (contribution C5 / paper Section VI).

One command builds a seeded synthetic population, runs the ablation B1..B4, computes
ranking, outcome, fairness and fraud metrics, and writes CSV / JSON / Markdown tables to
evaluation/results and 300 dpi figures to evaluation/figures.

    cd apps/ai
    python -m app.evaluation.harness            # default 500 users, 5 seeds
    python -m app.evaluation.harness --users 300 --seeds 3 --no-figures

Systems
    B1  TF-IDF keyword search over every listing (approximates keyword platforms)
    B2  Embedding similarity only (approximates the base paper's semantic matching)
    B3  Embeddings + hard filters (C1 verification gate, level, credits, availability)
    B4  Full pipeline: B3 + trust floor + collusion-flag exclusion + weighted score
        (0.45 sim, 0.30 trust, 0.15 availability, 0.10 level fit) + fairness re-rank
    B4-nofair  B4 without the fairness stage (ablation of paper §5.4)

The scoring constants mirror apps/api/src/config/constants.ts so the numbers describe
the code that actually ships.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import random
import time
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

import numpy as np

from .catalog import CATALOG, LEARN_TEMPLATES, TEACH_TEMPLATES

# ---- constants mirrored from apps/api/src/config/constants.ts ----
W_SIM, W_TRUST, W_AVAIL, W_LEVEL = 0.45, 0.30, 0.15, 0.10
MIN_TRUST = 40.0
PROVISIONAL_FLOOR = 40.0
PROVISIONAL_SESSIONS = 5
EXPOSURE_ALPHA = 0.35
NEW_USER_MIN_SHARE = 0.3
MAX_BALANCE = 60
POOL = 100
SEMANTIC_BAND = 0.65  # mirrors FAIRNESS_CONSTANTS.SEMANTIC_BAND in the API
K = 10

SKILLS = list(CATALOG.keys())
BLOCKS = 84  # 2-hour blocks per week


# ----------------------------------------------------------------------------------------
# Synthetic population
# ----------------------------------------------------------------------------------------
@dataclass
class User:
    id: int
    availability: set
    balance: int
    quality: float  # latent teaching quality (hidden from every system)
    kind: str = "genuine"  # genuine | fake_credential | colluder
    completed: int = 0
    positive: int = 0
    recent7d: int = 0
    trust: float = PROVISIONAL_FLOOR
    flagged: bool = False


@dataclass
class Offer:
    id: int
    user: int
    skill: str
    proficiency: int
    cost: int
    verified: bool
    text: str


@dataclass
class Want:
    id: int
    user: int
    skill: str
    target: int
    text: str


@dataclass
class Population:
    users: List[User]
    offers: List[Offer]
    wants: List[Want]
    sessions: List[Tuple[int, int, float]] = field(default_factory=list)  # (teacher, learner, t_hours)


def wilson_lower(pos: int, n: int, z: float = 1.96) -> float:
    if n == 0:
        return 0.0
    p = pos / n
    denom = 1 + z * z / n
    centre = p + z * z / (2 * n)
    margin = z * math.sqrt((p * (1 - p) + z * z / (4 * n)) / n)
    return (centre - margin) / denom


def _availability(rng: random.Random) -> set:
    # Evenings (blocks 9..11 of each day) and weekends are more popular
    weights = []
    for b in range(BLOCKS):
        day, slot = divmod(b, 12)
        w = 1.0
        if slot in (9, 10):
            w = 4.0
        if day in (0, 6) and 4 <= slot <= 10:
            w = 3.0
        if slot < 3:
            w = 0.1
        weights.append(w)
    n = rng.randint(3, 9)
    picked = set()
    while len(picked) < n:
        picked.add(rng.choices(range(BLOCKS), weights=weights)[0])
    return picked


def _teach_text(rng: random.Random, skill: str) -> str:
    _, teach, learn = CATALOG[skill]
    words = rng.sample(teach, 4)
    if rng.random() < 0.25:
        words[-1] = rng.choice(learn)
    t = rng.choice(TEACH_TEMPLATES)
    return t.format(a=words[0], A=words[0].capitalize(), b=words[1], c=words[2], d=words[3])


def _learn_text(rng: random.Random, skill: str, target: int) -> str:
    _, teach, learn = CATALOG[skill]
    words = rng.sample(learn, 3)
    if rng.random() < 0.2:
        words[1] = rng.choice(teach)
    if rng.random() < 0.3:
        words[0] = skill.split()[0].lower().strip("&")
    lvl = ["complete beginner", "beginner", "intermediate learner", "advanced learner", "expert"][target - 1]
    t = rng.choice(LEARN_TEMPLATES)
    return t.format(
        verb=rng.choice(["learn", "understand", "get better at", "start"]),
        x=words[0], y=words[1], z=words[2], lvl=lvl, lvl_cap=lvl.capitalize(),
    )


def build_population(n_users: int = 500, seed: int = 7) -> Population:
    rng = random.Random(seed)
    users: List[User] = []
    n_fake = max(1, round(n_users * 0.06))  # 30 of 500
    n_coll = max(4, round(n_users * 0.08) // 4 * 4)  # 40 of 500, in rings of 4
    for i in range(n_users):
        kind = "fake_credential" if i < n_fake else "colluder" if i < n_fake + n_coll else "genuine"
        if kind == "genuine":
            q = rng.betavariate(5, 2)
        elif kind == "fake_credential":
            q = rng.betavariate(1.5, 5)
        else:
            q = rng.betavariate(2, 4)
        users.append(User(i, _availability(rng), rng.choice([0, 1, 2, 3, 4, 5, 6, 8, 10, 12]), q, kind))

    offers: List[Offer] = []
    teachers = [u for u in users if u.kind != "genuine" or rng.random() < 0.62]
    for u in teachers:
        for skill in rng.sample(SKILLS, rng.choice([1, 1, 2])):
            if u.kind == "fake_credential":
                prof, verified = rng.randint(4, 5), rng.random() < 0.10  # must guess the quiz
            else:
                prof, verified = rng.randint(2, 5), rng.random() < 0.92
            offers.append(Offer(len(offers), u.id, skill, prof, rng.randint(1, 4), verified, _teach_text(rng, skill)))

    # History: heavy-tailed popularity among genuine teachers, observed via ratings
    teacher_ids = sorted({o.user for o in offers})
    for tid in teacher_ids:
        u = users[tid]
        if u.kind == "colluder":
            continue
        n = int(min(120, 3 * rng.paretovariate(1.1) - 3)) if rng.random() < 0.8 else 0
        u.completed = n
        u.positive = sum(rng.random() < u.quality for _ in range(n))
        u.recent7d = int(n * rng.uniform(0.05, 0.25))

    sessions: List[Tuple[int, int, float]] = []
    # Organic sessions (for the fraud detectors' denominator)
    for tid in teacher_ids:
        for _ in range(users[tid].completed):
            sessions.append((tid, rng.randrange(n_users), rng.uniform(0, 24 * 90)))
    # Collusion rings: dense reciprocal trading, perfect ratings, bursts in time
    coll = [u.id for u in users if u.kind == "colluder"]
    for r in range(0, len(coll), 4):
        ring = coll[r:r + 4]
        burst = rng.uniform(0, 24 * 80)
        for _ in range(rng.randint(14, 24)):
            a, b = rng.sample(ring, 2)
            sessions.append((a, b, burst + rng.uniform(0, 48)))
            users[a].completed += 1
            users[a].positive += 1
            users[a].recent7d += 1

    for u in users:
        u.trust = PROVISIONAL_FLOOR if u.completed < PROVISIONAL_SESSIONS else max(
            PROVISIONAL_FLOOR * 0.5, 100 * wilson_lower(u.positive, u.completed)
        )

    wants: List[Want] = []
    for u in users:
        own = {o.skill for o in offers if o.user == u.id}
        for skill in rng.sample([s for s in SKILLS if s not in own], rng.choice([1, 1, 2])):
            target = rng.choices([1, 2, 3, 4], weights=[4, 3, 2, 1])[0]
            wants.append(Want(len(wants), u.id, skill, target, _learn_text(rng, skill, target)))

    pop = Population(users, offers, wants, sessions)
    detect_collusion(pop)
    return pop


# ----------------------------------------------------------------------------------------
# Collusion detectors (Python port of apps/api/src/modules/admin/fraud.service.ts)
# ----------------------------------------------------------------------------------------
def detect_collusion(pop: Population) -> set:
    earned_from: Dict[int, Dict[int, int]] = defaultdict(lambda: defaultdict(int))
    total: Dict[int, int] = defaultdict(int)
    times: Dict[int, List[float]] = defaultdict(list)
    for t, l, ts in pop.sessions:
        earned_from[t][l] += 1
        total[t] += 1
        times[t].append(ts)
    flagged = set()
    # D1 pair concentration: > 40 % of earnings from one partner, at least 3 sessions
    for t, partners in earned_from.items():
        for l, c in partners.items():
            if c >= 3 and c / total[t] > 0.40:
                flagged.update({t, l})
    # D2 reciprocity: both directions trade with each other repeatedly
    for t, partners in earned_from.items():
        for l, c in partners.items():
            back = earned_from.get(l, {}).get(t, 0)
            if c >= 2 and back >= 2 and (c + back) >= 6:
                flagged.update({t, l})
    # D3 velocity: 6+ sessions inside any 24 h window
    for t, ts in times.items():
        ts.sort()
        j = 0
        for i in range(len(ts)):
            while ts[i] - ts[j] > 24:
                j += 1
            if i - j + 1 >= 6:
                flagged.add(t)
                break
    for u in pop.users:
        u.flagged = u.id in flagged
    return flagged


# ----------------------------------------------------------------------------------------
# Representations
# ----------------------------------------------------------------------------------------
class Embedder:
    """MiniLM when sentence-transformers and the model are available; otherwise Explicit
    Semantic Analysis (ESA, Gabrilovich & Markovitch 2007): a text is represented by its
    TF-IDF similarity to each entry of the platform's skill taxonomy, which plays the role
    of the world knowledge a pre-trained language model brings."""

    def __init__(self, corpus: Sequence[str], prefer_minilm: bool = True):
        self.backend = "esa-taxonomy"
        self._st = None
        if prefer_minilm:
            try:
                from sentence_transformers import SentenceTransformer  # type: ignore

                self._st = SentenceTransformer("all-MiniLM-L6-v2")
                self.backend = "all-MiniLM-L6-v2"
            except Exception:
                self._st = None
        if self._st is None:
            from sklearn.feature_extraction.text import TfidfVectorizer

            concepts = catalog_corpus()
            self._tfidf = TfidfVectorizer(sublinear_tf=True, stop_words="english").fit(list(concepts) + list(corpus))
            self._concepts = self._tfidf.transform(concepts)

    def encode(self, texts: Sequence[str]) -> np.ndarray:
        if self._st is not None:
            return np.asarray(self._st.encode(list(texts), normalize_embeddings=True))
        v = (self._tfidf.transform(texts) @ self._concepts.T).toarray()
        n = np.linalg.norm(v, axis=1, keepdims=True)
        n[n == 0] = 1
        return v / n


def catalog_corpus() -> List[str]:
    # The platform's skill taxonomy: every entry lists expert and beginner vocabulary.
    return [f"{name}. {' '.join(t)}. {' '.join(l)}." for name, (_, t, l) in CATALOG.items()]


# ----------------------------------------------------------------------------------------
# Systems
# ----------------------------------------------------------------------------------------
def level_fit(prof: int, target: int) -> float:
    gap = prof - target
    if gap < 0:
        return 0.0
    if gap <= 1:
        return 1.0
    return max(0.4, 1 - (gap - 1) * 0.2)


def feasible(pop: Population, w: Want, o: Offer) -> bool:
    lu, tu = pop.users[w.user], pop.users[o.user]
    return (
        o.proficiency >= w.target
        and o.cost <= lu.balance
        and bool(lu.availability & tu.availability)
        and tu.balance < MAX_BALANCE
    )


def relevance(pop: Population, w: Want, o: Offer) -> int:
    """Graded ground truth: 2 = feasible and high latent quality, 1 = feasible and decent, 0 otherwise."""
    if o.skill != w.skill or o.user == w.user or not feasible(pop, w, o):
        return 0
    q = pop.users[o.user].quality
    if q < 0.4:
        return 0
    return 2 if q >= 0.7 else 1


def fair_top_k(items: List[Tuple[float, bool, int]], k: int, share: float) -> List[int]:
    srt = sorted(items, key=lambda x: -x[0])
    prot = [x for x in srt if x[1]]
    rest = [x for x in srt if not x[1]]
    out, new = [], 0
    while len(out) < k and (prot or rest):
        need = math.floor((len(out) + 1) * share)
        if new < need and prot:
            pick = prot.pop(0)
        elif prot and (not rest or prot[0][0] >= rest[0][0]):
            pick = prot.pop(0)
        else:
            pick = rest.pop(0)
        new += pick[1]
        out.append(pick[2])
    return out


class Systems:
    def __init__(self, pop: Population, prefer_minilm: bool = True):
        from sklearn.feature_extraction.text import TfidfVectorizer

        self.pop = pop
        offer_texts = [o.text for o in pop.offers]
        want_texts = [w.text for w in pop.wants]
        self.tfidf = TfidfVectorizer(stop_words="english").fit(offer_texts + want_texts)
        self.o_tfidf = self.tfidf.transform(offer_texts)
        self.w_tfidf = self.tfidf.transform(want_texts)
        self.embedder = Embedder(offer_texts + want_texts, prefer_minilm)
        self.o_emb = self.embedder.encode(offer_texts)
        self.w_emb = self.embedder.encode(want_texts)

    def _not_self(self, w: Want) -> np.ndarray:
        return np.array([o.user != w.user for o in self.pop.offers])

    def b1(self, w: Want, k: int = K) -> List[int]:
        sims = (self.o_tfidf @ self.w_tfidf[w.id].T).toarray().ravel()
        sims[~self._not_self(w)] = -1
        return list(np.argsort(-sims)[:k])

    def _pool(self, w: Want) -> Tuple[np.ndarray, np.ndarray]:
        sims = np.clip(self.o_emb @ self.w_emb[w.id], 0, 1)
        sims_masked = np.where(self._not_self(w), sims, -1)
        return np.argsort(-sims_masked)[:POOL], sims

    def b2(self, w: Want, k: int = K) -> List[int]:
        idx, _ = self._pool(w)
        return list(idx[:k])

    def _filtered(self, w: Want, full: bool) -> Tuple[List[int], np.ndarray]:
        idx, sims = self._pool(w)
        keep = []
        top = float(sims[idx[0]]) if len(idx) else 0.0
        for i in idx:
            if full and sims[i] < SEMANTIC_BAND * top:
                continue
            o = self.pop.offers[i]
            t = self.pop.users[o.user]
            if not o.verified or not feasible(self.pop, w, o):
                continue
            if full and (t.trust < MIN_TRUST or t.flagged):
                continue
            keep.append(int(i))
        return keep, sims

    def b3(self, w: Want, k: int = K) -> List[int]:
        keep, _ = self._filtered(w, full=False)
        return keep[:k]

    def b4(self, w: Want, k: int = K, fairness: bool = True) -> List[int]:
        keep, sims = self._filtered(w, full=True)
        lu = self.pop.users[w.user]
        items = []
        for i in keep:
            o = self.pop.offers[i]
            t = self.pop.users[o.user]
            overlap = len(lu.availability & t.availability) * 120
            raw = (
                W_SIM * sims[i]
                + W_TRUST * t.trust / 100
                + W_AVAIL * min(1.0, overlap / 120)
                + W_LEVEL * level_fit(o.proficiency, w.target)
            )
            disc = 1 / (1 + EXPOSURE_ALPHA * math.log(1 + t.recent7d)) if fairness else 1.0
            is_new = t.completed < PROVISIONAL_SESSIONS
            items.append((raw * disc, is_new, i))
        if fairness:
            return fair_top_k(items, k, NEW_USER_MIN_SHARE)
        return [i for _, _, i in sorted(items, key=lambda x: -x[0])[:k]]


# ----------------------------------------------------------------------------------------
# Metrics
# ----------------------------------------------------------------------------------------
def ndcg_at_k(rels: List[int], ideal: List[int], k: int) -> float:
    dcg = sum((2 ** r - 1) / math.log2(i + 2) for i, r in enumerate(rels[:k]))
    idcg = sum((2 ** r - 1) / math.log2(i + 2) for i, r in enumerate(sorted(ideal, reverse=True)[:k]))
    return dcg / idcg if idcg > 0 else 0.0


def gini(values: Sequence[float]) -> float:
    x = np.sort(np.asarray(values, dtype=float))
    n, s = len(x), x.sum()
    if n == 0 or s == 0:
        return 0.0
    return float((2 * np.sum((np.arange(1, n + 1)) * x)) / (n * s) - (n + 1) / n)


def evaluate_system(pop: Population, rank_fn, rng: random.Random) -> Dict[str, float]:
    p5, r10, nd, mrr, feas5 = [], [], [], [], []
    accepted = completed = trials = 0
    fake_shown = 0
    exposure: Dict[int, int] = defaultdict(int)
    new_share = []
    per_offer_rel: Dict[int, List[int]] = {}
    for w in pop.wants:
        all_rel = [relevance(pop, w, o) for o in pop.offers]
        n_rel = sum(1 for r in all_rel if r > 0)
        if n_rel == 0:
            continue
        ranked = rank_fn(w)
        rels = [all_rel[i] for i in ranked]
        p5.append(sum(1 for r in rels[:5] if r > 0) / 5)
        r10.append(sum(1 for r in rels[:10] if r > 0) / n_rel)
        nd.append(ndcg_at_k(rels, all_rel, 10))
        first = next((i for i, r in enumerate(rels) if r > 0), None)
        mrr.append(0 if first is None else 1 / (first + 1))
        feas5.append(np.mean([feasible(pop, w, pop.offers[i]) and pop.offers[i].skill == w.skill for i in ranked[:5]]) if ranked else 0)
        for i in ranked:
            exposure[pop.offers[i].user] += 1
            if pop.users[pop.offers[i].user].kind == "fake_credential":
                fake_shown += 1
        if ranked:
            new_share.append(np.mean([pop.users[pop.offers[i].user].completed < PROVISIONAL_SESSIONS for i in ranked]))
        # Simulated booking: position-biased choice among the top 3
        trials += 1
        if ranked:
            choice = ranked[min(len(ranked) - 1, rng.choices([0, 1, 2], weights=[0.6, 0.25, 0.15])[0])]
            o = pop.offers[choice]
            if o.skill == w.skill and feasible(pop, w, o):
                accepted += 1
                if rng.random() < pop.users[o.user].quality:
                    completed += 1
    genuine_teachers = {o.user for o in pop.offers if pop.users[o.user].kind == "genuine" and o.verified}
    exp_vals = [exposure.get(t, 0) for t in genuine_teachers]
    return {
        "queries": len(p5),
        "precision@5": float(np.mean(p5)),
        "recall@10": float(np.mean(r10)),
        "ndcg@10": float(np.mean(nd)),
        "mrr": float(np.mean(mrr)),
        "feasible@5": float(np.mean(feas5)),
        "acceptance_rate": accepted / max(trials, 1),
        "completion_rate": completed / max(trials, 1),
        "exposure_gini": gini(exp_vals),
        "teacher_coverage": float(np.mean([v > 0 for v in exp_vals])) if exp_vals else 0.0,
        "new_teacher_share@10": float(np.mean(new_share)) if new_share else 0.0,
        "fake_credential_impressions": fake_shown,
        "_exposure": exp_vals,
    }


def fraud_metrics(pop: Population) -> Dict[str, float]:
    truth = {u.id for u in pop.users if u.kind == "colluder"}
    pred = {u.id for u in pop.users if u.flagged}
    tp = len(truth & pred)
    fake_offers = [o for o in pop.offers if pop.users[o.user].kind == "fake_credential"]
    return {
        "collusion_precision": tp / len(pred) if pred else 0.0,
        "collusion_recall": tp / len(truth) if truth else 0.0,
        "flagged_accounts": len(pred),
        "colluding_accounts": len(truth),
        "fake_credential_block_rate": float(np.mean([not o.verified for o in fake_offers])) if fake_offers else 0.0,
    }


# ----------------------------------------------------------------------------------------
# Runner
# ----------------------------------------------------------------------------------------
SYSTEM_LABELS = {
    "B1": "TF-IDF keyword",
    "B2": "Embeddings only",
    "B3": "Embeddings + filters",
    "B4-nofair": "Full pipeline, no fairness",
    "B4": "Full pipeline (proposed)",
}


def run(n_users: int = 500, seeds: int = 5, out_root: Optional[Path] = None, figures: bool = True,
        prefer_minilm: bool = True) -> Dict:
    t0 = time.time()
    per_seed: Dict[str, List[Dict]] = defaultdict(list)
    fraud: List[Dict] = []
    backend = None
    dataset_stats = {}
    for s in range(seeds):
        pop = build_population(n_users, seed=1000 + s)
        sysm = Systems(pop, prefer_minilm)
        backend = sysm.embedder.backend
        rng = random.Random(42 + s)
        fns = {
            "B1": sysm.b1,
            "B2": sysm.b2,
            "B3": sysm.b3,
            "B4-nofair": lambda w: sysm.b4(w, fairness=False),
            "B4": sysm.b4,
        }
        for name, fn in fns.items():
            per_seed[name].append(evaluate_system(pop, fn, random.Random(rng.random())))
        fraud.append(fraud_metrics(pop))
        if s == 0:
            pairs = sum(1 for w in pop.wants for o in pop.offers if relevance(pop, w, o) > 0)
            dataset_stats = {
                "users": len(pop.users),
                "skills": len(CATALOG),
                "categories": len({c for c, _, _ in CATALOG.values()}),
                "offers": len(pop.offers),
                "learning_requests": len(pop.wants),
                "ground_truth_compatible_pairs": pairs,
                "colluding_accounts": sum(u.kind == "colluder" for u in pop.users),
                "fake_credential_accounts": sum(u.kind == "fake_credential" for u in pop.users),
            }
            if out_root:
                _write_dataset(out_root / "evaluation" / "datasets", pop)

    summary = {}
    exposures = {}
    for name, runs in per_seed.items():
        keys = [k for k in runs[0] if not k.startswith("_")]
        summary[name] = {k: float(np.mean([r[k] for r in runs])) for k in keys}
        summary[name].update({f"{k}_std": float(np.std([r[k] for r in runs])) for k in ("precision@5", "ndcg@10", "completion_rate", "exposure_gini")})
        exposures[name] = runs[0]["_exposure"]
    fraud_summary = {k: float(np.mean([f[k] for f in fraud])) for k in fraud[0]}

    result = {
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "embedding_backend": backend,
        "seeds": seeds,
        "dataset": dataset_stats,
        "systems": summary,
        "fraud": fraud_summary,
        "runtime_sec": round(time.time() - t0, 1),
    }
    if out_root:
        _write_results(out_root, result, exposures, figures)
    return result


def _write_dataset(folder: Path, pop: Population) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    with open(folder / "offers.csv", "w", newline="", encoding="utf-8") as f:
        wr = csv.writer(f)
        wr.writerow(["offer_id", "user_id", "skill", "proficiency", "credit_cost", "verified", "user_kind", "trust", "text"])
        for o in pop.offers:
            u = pop.users[o.user]
            wr.writerow([o.id, o.user, o.skill, o.proficiency, o.cost, o.verified, u.kind, round(u.trust, 1), o.text])
    with open(folder / "learning_requests.csv", "w", newline="", encoding="utf-8") as f:
        wr = csv.writer(f)
        wr.writerow(["want_id", "user_id", "skill", "target_level", "balance", "text"])
        for w in pop.wants:
            wr.writerow([w.id, w.user, w.skill, w.target, pop.users[w.user].balance, w.text])


def _write_results(root: Path, result: Dict, exposures: Dict[str, List[int]], figures: bool) -> None:
    res_dir = root / "evaluation" / "results"
    res_dir.mkdir(parents=True, exist_ok=True)
    (res_dir / "results.json").write_text(json.dumps(result, indent=2))
    cols = ["precision@5", "recall@10", "ndcg@10", "mrr", "feasible@5", "acceptance_rate", "completion_rate",
            "exposure_gini", "teacher_coverage", "new_teacher_share@10", "fake_credential_impressions"]
    with open(res_dir / "ablation.csv", "w", newline="") as f:
        wr = csv.writer(f)
        wr.writerow(["system", "description"] + cols)
        for name, m in result["systems"].items():
            wr.writerow([name, SYSTEM_LABELS[name]] + [round(m[c], 4) for c in cols])
    with open(res_dir / "fraud.csv", "w", newline="") as f:
        wr = csv.writer(f)
        wr.writerow(list(result["fraud"].keys()))
        wr.writerow([round(v, 4) for v in result["fraud"].values()])

    s = result["systems"]
    lines = [
        "# SkillSwap ablation results",
        "",
        f"Generated {result['generated_at']} | embedding backend: `{result['embedding_backend']}` | "
        f"{result['seeds']} seeds | {result['dataset'].get('users')} users, {result['dataset'].get('skills')} skills, "
        f"{result['dataset'].get('ground_truth_compatible_pairs')} ground-truth compatible pairs",
        "",
        "| System | P@5 | R@10 | NDCG@10 | MRR | Feasible@5 | Acceptance | Completion | Exposure Gini | New-teacher share |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for name, m in s.items():
        lines.append(
            f"| {name} {SYSTEM_LABELS[name]} | {m['precision@5']:.3f} | {m['recall@10']:.3f} | {m['ndcg@10']:.3f} | {m['mrr']:.3f} | "
            f"{m['feasible@5']:.3f} | {m['acceptance_rate']:.1%} | {m['completion_rate']:.1%} | {m['exposure_gini']:.3f} | {m['new_teacher_share@10']:.1%} |"
        )
    fr = result["fraud"]
    lines += [
        "",
        f"Collusion detection: precision {fr['collusion_precision']:.2f}, recall {fr['collusion_recall']:.2f} "
        f"({fr['flagged_accounts']:.0f} flagged / {fr['colluding_accounts']:.0f} colluding). "
        f"Fake-credential block rate (C1 gate): {fr['fake_credential_block_rate']:.1%}.",
        "",
        f"Headline: the full pipeline (B4) moved simulated session completion from "
        f"{s['B2']['completion_rate']:.1%} (embeddings only, B2) to {s['B4']['completion_rate']:.1%}, "
        f"while exposure Gini went from {s['B2']['exposure_gini']:.3f} to {s['B4']['exposure_gini']:.3f}.",
    ]
    (res_dir / "results.md").write_text("\n".join(lines) + "\n")

    if not figures:
        return
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except Exception:
        return
    fig_dir = root / "evaluation" / "figures"
    fig_dir.mkdir(parents=True, exist_ok=True)
    names = list(s.keys())
    metrics = [("precision@5", "Precision@5"), ("ndcg@10", "NDCG@10"), ("completion_rate", "Completion rate")]
    x = np.arange(len(names))
    fig, ax = plt.subplots(figsize=(7.5, 3.6))
    width = 0.26
    colors = ["#0f766e", "#64748b", "#d97706"]
    for j, (key, label) in enumerate(metrics):
        ax.bar(x + (j - 1) * width, [s[n][key] for n in names], width, label=label, color=colors[j])
    ax.set_xticks(x, names)
    ax.set_ylim(0, 1)
    ax.set_ylabel("Score")
    ax.set_title("Matching quality and outcomes across the ablation")
    ax.legend(frameon=False, fontsize=8, ncols=3, loc="upper left")
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(fig_dir / "ablation_quality.png", dpi=300)
    plt.close(fig)

    fig, ax = plt.subplots(figsize=(4.6, 4.2))
    for name, color in (("B2", "#64748b"), ("B4-nofair", "#d97706"), ("B4", "#0f766e")):
        v = np.sort(np.asarray(exposures[name], dtype=float))
        if v.sum() == 0:
            continue
        cum = np.concatenate([[0], np.cumsum(v) / v.sum()])
        ax.plot(np.linspace(0, 1, len(cum)), cum, label=f"{name} (Gini {s[name]['exposure_gini']:.2f})", color=color)
    ax.plot([0, 1], [0, 1], "--", color="#cbd5e1", label="Perfect equality")
    ax.set_xlabel("Share of verified teachers")
    ax.set_ylabel("Share of match exposure")
    ax.set_title("Exposure Lorenz curves")
    ax.legend(frameon=False, fontsize=8)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(fig_dir / "exposure_lorenz.png", dpi=300)
    plt.close(fig)


def repo_root() -> Path:
    return Path(__file__).resolve().parents[4]


def main() -> None:
    ap = argparse.ArgumentParser(description="SkillSwap ablation benchmark (C5)")
    ap.add_argument("--users", type=int, default=500)
    ap.add_argument("--seeds", type=int, default=5)
    ap.add_argument("--no-figures", action="store_true")
    ap.add_argument("--lsa", action="store_true", help="force the offline LSA embedder instead of MiniLM")
    ap.add_argument("--out", type=Path, default=None, help="repository root (default: auto)")
    args = ap.parse_args()
    res = run(args.users, args.seeds, args.out or repo_root(), not args.no_figures, prefer_minilm=not args.lsa)
    print(json.dumps({k: v for k, v in res.items() if k != "systems"}, indent=2))
    for name, m in res["systems"].items():
        print(f"{name:10s} P@5={m['precision@5']:.3f} NDCG@10={m['ndcg@10']:.3f} "
              f"completion={m['completion_rate']:.1%} gini={m['exposure_gini']:.3f} new@10={m['new_teacher_share@10']:.1%}")


if __name__ == "__main__":
    main()
