"""
Application configuration.
"""
from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Settings
    API_TITLE: str = "Customer Retention Command Center"
    API_VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/retention_db"
    
    # Paths
    PROJECT_ROOT: Path = Path(__file__).parent.parent.parent.parent
    DATA_SCIENCE_DIR: Path = PROJECT_ROOT / "data_science"
    MODELS_DIR: Path = DATA_SCIENCE_DIR / "models"
    
    # Model settings
    DEFAULT_MODEL_TYPE: str = "T-Learner"
    
    class Config:
        env_file = ".env"
        extra = "allow"


settings = Settings()
