from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from app.services.embedder import embedder_service
from app.services.similarity import similarity_service

router = APIRouter(prefix="/match", tags=["Match Reranker"])

class MatchRerankRequest(BaseModel):
    query_text: str
    candidates: List[Dict[str, Any]]
    query_vector: Optional[List[float]] = None

@router.post("")
async def rerank_matches(request: MatchRerankRequest):
    if request.query_vector:
        q_vec = request.query_vector
    else:
        q_vec = embedder_service.embed_texts([request.query_text])[0]

    ranked = similarity_service.rank_candidates(q_vec, request.candidates)
    return {
        "ranked_candidates": ranked,
        "query": request.query_text,
        "query_dim": len(q_vec),
    }
