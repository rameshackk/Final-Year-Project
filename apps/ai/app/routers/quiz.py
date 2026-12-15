from fastapi import APIRouter
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/quiz", tags=["Quiz Generation"])

class QuizRequest(BaseModel):
    skill_name: str
    proficiency_level: int

class MCQOption(BaseModel):
    id: str
    text: str

class MCQQuestion(BaseModel):
    id: int
    question: str
    options: List[MCQOption]
    correct_option_id: str

@router.post("/generate")
async def generate_quiz(request: QuizRequest):
    return {
        "skill": request.skill_name,
        "level": request.proficiency_level,
        "questions": [],
    }
