"""
Customer Retention Command Center - Backend API
================================================
FastAPI-based REST API for serving uplift predictions and customer insights.
"""
import os
import sys
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Add data_science to path for model imports
sys.path.insert(0, str(Path(__file__).parent.parent / "data_science"))

from app.api import router as api_router
from app.core.config import settings
from app.core.model_loader import ModelManager


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup: Load ML models
    print("[Startup] Loading ML models...")
    ModelManager.load_models()
    print("[Startup] Models loaded successfully!")
    
    yield
    
    # Shutdown: Cleanup
    print("[Shutdown] Cleaning up...")


app = FastAPI(
    title="Customer Retention Command Center API",
    description="Causal Inference-based API for customer segmentation and retention strategies",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api/v1")


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "Customer Retention Command Center",
        "version": "1.0.0",
    }


@app.get("/health")
async def health_check():
    """Detailed health check."""
    return {
        "status": "healthy",
        "models_loaded": ModelManager.is_loaded(),
        "database": "connected",  # TODO: Add actual DB check
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
