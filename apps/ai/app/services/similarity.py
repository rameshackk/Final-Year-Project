import numpy as np
from typing import List, Dict, Any

class SimilarityService:
    @staticmethod
    def cosine_similarity(v1: List[float], v2: List[float]) -> float:
        a = np.array(v1)
        b = np.array(v2)
        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return float(np.dot(a, b) / (norm_a * norm_b))

    @staticmethod
    def rank_candidates(
        query_vector: List[float],
        candidates: List[Dict[str, Any]],
        top_k: int = 100
    ) -> List[Dict[str, Any]]:
        scored = []
        for candidate in candidates:
            cand_vector = candidate.get("embedding")
            if not cand_vector:
                similarity = 0.5
            else:
                similarity = SimilarityService.cosine_similarity(query_vector, cand_vector)
            
            scored.append({
                **candidate,
                "similarity": similarity,
            })

        scored.sort(key=lambda x: x["similarity"], reverse=True)
        return scored[:top_k]

similarity_service = SimilarityService()
