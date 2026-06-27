from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    API_BASE_URL: str = "http://localhost:8000"
    DATABASE_URL: str = "sqlite:///./codeguard.db"
    FRONTEND_URL: str = "http://localhost:3000"
    
    # API Keys
    GROQ_API_KEY: Optional[str] = None
    HINDSIGHT_API_KEY: Optional[str] = None
    HINDSIGHT_API_URL: str = "https://api.hindsight.vectorize.io"
    HINDSIGHT_BANK_ID: str = "codeguard-ai"
    XAI_API_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    
    # Storage (outside backend directory to avoid Uvicorn reloading)
    UPLOAD_DIR: str = "../storage/uploads"
    EXTRACT_DIR: str = "../storage/extracted"
    
    class Config:
        env_file = ".env"


settings = Settings()
