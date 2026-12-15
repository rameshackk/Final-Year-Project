import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "SkillSwap AI Service"
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    MODEL_NAME: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIM: int = 384
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
    ENVIRONMENT: str = os.getenv("NODE_ENV", "development")

    class Config:
        env_file = "../../.env"
        extra = "ignore"

settings = Settings()
