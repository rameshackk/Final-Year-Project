# SkillSwap ablation results

Generated 2026-12-15 05:27:26 | embedding backend: `esa-taxonomy` | 5 seeds | 500 users, 60 skills, 1488 ground-truth compatible pairs

| System | P@5 | R@10 | NDCG@10 | MRR | Feasible@5 | Acceptance | Completion | Exposure Gini | New-teacher share |
|---|---|---|---|---|---|---|---|---|---|
| B1 TF-IDF keyword | 0.087 | 0.172 | 0.143 | 0.207 | 0.106 | 15.7% | 9.1% | 0.844 | 68.2% |
| B2 Embeddings only | 0.370 | 0.951 | 0.625 | 0.585 | 0.445 | 45.7% | 29.0% | 0.294 | 71.1% |
| B3 Embeddings + filters | 0.494 | 0.902 | 0.827 | 0.897 | 0.565 | 84.1% | 55.2% | 0.399 | 73.1% |
| B4-nofair Full pipeline, no fairness | 0.445 | 0.788 | 0.779 | 0.889 | 0.873 | 89.5% | 63.8% | 0.432 | 84.0% |
| B4 Full pipeline (proposed) | 0.444 | 0.788 | 0.778 | 0.894 | 0.870 | 89.2% | 64.4% | 0.433 | 84.2% |

Collusion detection: precision 0.87, recall 0.71 (33 flagged / 40 colluding). Fake-credential block rate (C1 gate): 87.8%.

Headline: the full pipeline (B4) moved simulated session completion from 29.0% (embeddings only, B2) to 64.4%, while exposure Gini went from 0.294 to 0.433.
