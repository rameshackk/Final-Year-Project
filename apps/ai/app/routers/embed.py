from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from app.services.embedder import embedder_service

router = APIRouter(prefix="/embed", tags=["Embeddings"])

class EmbedRequest(BaseModel):
    texts: List[str]

class EmbedResponse(BaseModel):
    embeddings: List[List[float]]
    dim: int

@router.post("", response_model=EmbedResponse)
async def generate_embeddings(request: EmbedRequest):
    embeddings = embedder_service.embed_texts(request.texts)
    return EmbedResponse(
        embeddings=embeddings,
        dim=embedder_service.dim,
    )
