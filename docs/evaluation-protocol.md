# Evaluation Protocol & Metrics (C5)

## Ablation Systems
- **B1:** TF-IDF keyword search (baseline benchmark)
- **B2:** Vector embeddings only (base paper equivalent)
- **B3:** Vector embeddings + Hard constraint filters
- **B4:** Full Proposed Pipeline (Embeddings + Hard Filters + Wilson Trust + Fairness Rerank)

## Metrics Evaluated
1. **Precision@5 & Recall@10:** Relevance quality
2. **NDCG@10:** Ranking accuracy
3. **Simulated Completion Rate (%):** Trust-weighted session success
4. **Gini Coefficient of Teacher Exposure:** Fairness & distribution balance
5. **Collusion Precision & Recall:** Graph fraud detection efficacy
