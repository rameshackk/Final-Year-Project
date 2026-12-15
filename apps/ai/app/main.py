from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import embed, match, quiz, tutor, evaluate

app = FastAPI(
    title="SkillSwap AI Service",
    description="Vector Embeddings, Claude Doubt Clearance & Quiz Generation, and Empirical Evaluation Harness",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(embed.router)
app.include_router(match.router)
app.include_router(quiz.router)
app.include_router(tutor.router)
app.include_router(evaluate.router)

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "skillswap-ai",
        "model": settings.MODEL_NAME,
        "embedding_dim": settings.EMBEDDING_DIM,
    }

@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "endpoints": ["/embed", "/match", "/quiz", "/tutor", "/evaluate"],
    }
