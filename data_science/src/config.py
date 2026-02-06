"""
Configuration module for Data Science pipeline.
Contains paths, hyperparameters, and constants.
"""
import os
from pathlib import Path

# ============================================
# PATHS
# ============================================
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"
MODELS_DIR = BASE_DIR / "models"

# Create directories if they don't exist
for dir_path in [DATA_DIR, RAW_DATA_DIR, PROCESSED_DATA_DIR, MODELS_DIR]:
    dir_path.mkdir(parents=True, exist_ok=True)

# ============================================
# DATA SETTINGS
# ============================================
SAMPLE_SIZE = 500_000  # Number of rows to sample for development
RANDOM_SEED = 42
TEST_SIZE = 0.2

# Feature columns (Criteo Uplift dataset has f0-f11)
FEATURE_COLS = [f"f{i}" for i in range(12)]
TREATMENT_COL = "treatment"
TARGET_COL = "conversion"  # or "visit"

# ============================================
# MODEL HYPERPARAMETERS (LightGBM)
# ============================================
LGBM_PARAMS = {
    "objective": "binary",
    "metric": "auc",
    "boosting_type": "gbdt",
    "num_leaves": 31,
    "learning_rate": 0.05,
    "feature_fraction": 0.9,
    "bagging_fraction": 0.8,
    "bagging_freq": 5,
    "verbose": -1,
    "n_estimators": 100,
    "random_state": RANDOM_SEED,
}

# ============================================
# SEGMENTATION THRESHOLDS
# ============================================
UPLIFT_THRESHOLD_HIGH = 0.01  # Top performers
UPLIFT_THRESHOLD_LOW = -0.01  # Negative effect
PROPENSITY_THRESHOLD = 0.5  # Base conversion probability

# Segment names
SEGMENT_PERSUADABLES = "Persuadables"
SEGMENT_SURE_THINGS = "Sure Things"
SEGMENT_LOST_CAUSES = "Lost Causes"
SEGMENT_SLEEPING_DOGS = "Sleeping Dogs"

# ============================================
# LOGGING
# ============================================
LOG_FORMAT = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
LOG_LEVEL = "INFO"


def get_logger(name: str):
    """Create a logger with consistent formatting."""
    import logging
    
    logger = logging.getLogger(name)
    logger.setLevel(LOG_LEVEL)
    
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter(LOG_FORMAT))
        logger.addHandler(handler)
    
    return logger
