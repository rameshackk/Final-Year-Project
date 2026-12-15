import asyncio
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.evaluation.harness import repo_root, run

router = APIRouter(prefix="/evaluate", tags=["Evaluation Harness"])


class EvaluationRunRequest(BaseModel):
    sample_size: int = Field(500, ge=50, le=5000, description="number of synthetic users")
    seeds: int = Field(3, ge=1, le=20)
    generate_figures: bool = True
    write_files: bool = True


@router.post("/run")
async def run_evaluation_suite(request: EvaluationRunRequest):
    """Runs the real ablation benchmark (B1..B4) and returns the measured metrics."""
    out: Path | None = repo_root() if request.write_files else None
    result = await asyncio.to_thread(
        run, request.sample_size, request.seeds, out, request.generate_figures
    )
    return {"status": "completed", "sample_size": request.sample_size, **result}
