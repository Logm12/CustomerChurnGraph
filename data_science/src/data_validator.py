"""
Data Validator Module
=====================
Simple data validation without Pandera (to avoid pandas version conflicts).
Ensures 'Garbage In, Garbage Out' protection.
"""
import polars as pl
from .config import FEATURE_COLS, TREATMENT_COL, TARGET_COL


def validate_data(df: pl.DataFrame) -> pl.DataFrame:
    """
    Validate Polars DataFrame for required columns and basic data quality.
    
    Args:
        df: Polars DataFrame input
        
    Returns:
        Validated Polars DataFrame (or raises ValueError)
    """
    required_cols = FEATURE_COLS + [TREATMENT_COL]
    missing_cols = [col for col in required_cols if col not in df.columns]
    
    if missing_cols:
        raise ValueError(f"Missing required columns: {missing_cols}")
    
    # Check for nulls in required columns
    for col in required_cols:
        null_count = df.filter(pl.col(col).is_null()).height
        if null_count > 0:
            print(f"[Validator] Warning: {null_count} nulls in column '{col}'")
    
    # Check treatment is binary
    if TREATMENT_COL in df.columns:
        unique_vals = df[TREATMENT_COL].unique().to_list()
        if not set(unique_vals).issubset({0, 1}):
            raise ValueError(f"Treatment column must be binary (0/1), got: {unique_vals}")
    
    print(f"[Validator] Data validation passed: {df.height} rows, {df.width} columns")
    return df

