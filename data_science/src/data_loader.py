"""
Data Loader Module - Criteo Uplift Dataset
==========================================
Uses scikit-uplift to download the Criteo dataset and samples it for development.
Uses Polars for efficient data processing.
"""
import polars as pl
from pathlib import Path
from typing import Tuple, Optional
import numpy as np

from .config import (
    RAW_DATA_DIR,
    PROCESSED_DATA_DIR,
    SAMPLE_SIZE,
    RANDOM_SEED,
    TEST_SIZE,
    FEATURE_COLS,
    TREATMENT_COL,
    TARGET_COL,
    get_logger,
)

logger = get_logger(__name__)


def console_log(func_name: str, message: str) -> None:
    """Helper function for console logging with function context."""
    print(f"[{func_name}] {message}")


def generate_synthetic_uplift_data(
    n_samples: int = 100_000,
    n_features: int = 12,
    random_seed: int = RANDOM_SEED,
) -> pl.DataFrame:
    """
    Generate synthetic uplift data similar to Criteo dataset structure.
    
    This is used as a fallback when the real dataset is unavailable,
    or for quick testing without downloading large files.
    
    Args:
        n_samples: Number of samples to generate
        n_features: Number of features (default 12 like Criteo)
        random_seed: Random seed for reproducibility
        
    Returns:
        Polars DataFrame with synthetic data
    """
    console_log("generate_synthetic_uplift_data", f"Generating {n_samples:,} synthetic samples")
    
    np.random.seed(random_seed)
    
    # Generate features (12 features like Criteo: f0-f11)
    data = {}
    for i in range(n_features):
        # Mix of continuous and discrete features
        if i < 6:
            # Continuous features (standardized)
            data[f"f{i}"] = np.random.randn(n_samples)
        else:
            # Discrete/categorical features
            data[f"f{i}"] = np.random.randint(0, 10, n_samples).astype(float)
    
    # Generate treatment assignment (random, ~50/50 split)
    treatment = np.random.binomial(1, 0.5, n_samples)
    data["treatment"] = treatment
    
    # Generate base propensity (influenced by features)
    base_propensity = 0.05 + 0.1 * (data["f0"] > 0) + 0.05 * (data["f1"] > 0)
    base_propensity = np.clip(base_propensity, 0.01, 0.99)
    
    # Generate treatment effect (heterogeneous - varies by customer)
    # Customers with high f2, f3 values benefit more from treatment
    treatment_effect = 0.02 * (data["f2"] > 0) + 0.03 * (data["f3"] > 0.5)
    treatment_effect += 0.01 * np.random.randn(n_samples)  # Add noise
    
    # Some customers are "sleeping dogs" (negative treatment effect)
    sleeping_dog_mask = (data["f4"] > 1.5) & (data["f5"] < -0.5)
    treatment_effect[sleeping_dog_mask] = -0.05
    
    # Generate outcomes
    # P(conversion) = base_propensity + treatment * treatment_effect
    conversion_prob = base_propensity + treatment * treatment_effect
    conversion_prob = np.clip(conversion_prob, 0, 1)
    
    data["conversion"] = np.random.binomial(1, conversion_prob)
    data["visit"] = np.random.binomial(1, np.clip(conversion_prob * 3, 0, 1))
    
    df = pl.DataFrame(data)
    
    console_log("generate_synthetic_uplift_data", 
               f"Generated data shape: {df.shape}, Conversion rate: {df['conversion'].mean():.3f}")
    
    return df


def load_criteo_with_sklift(sample_size: int = SAMPLE_SIZE) -> Optional[pl.DataFrame]:
    """
    Try to load Criteo dataset using scikit-uplift library.
    
    Args:
        sample_size: Number of samples to use
        
    Returns:
        Polars DataFrame or None if loading fails
    """
    try:
        from sklift.datasets import fetch_criteo
        console_log("load_criteo_with_sklift", "Attempting to load via scikit-uplift...")
        
        # This may take a while on first run (downloads ~460MB)
        dataset = fetch_criteo(target_col='conversion', percent10=True)  # Use 10% subset
        
        # Convert to Polars
        X = dataset.data
        y = dataset.target
        treatment = dataset.treatment
        
        # Create DataFrame
        df = pl.DataFrame(X)
        df = df.with_columns([
            pl.Series("treatment", treatment),
            pl.Series("conversion", y),
        ])
        
        # Sample if needed
        if len(df) > sample_size:
            df = df.sample(n=sample_size, seed=RANDOM_SEED)
        
        console_log("load_criteo_with_sklift", f"Loaded {len(df):,} samples from Criteo")
        return df
        
    except Exception as e:
        console_log("load_criteo_with_sklift", f"Failed to load: {e}")
        return None


def load_raw_data(
    sample_size: int = SAMPLE_SIZE,
    random_seed: int = RANDOM_SEED,
    use_synthetic: bool = False,
) -> pl.DataFrame:
    """
    Load uplift dataset. Tries multiple sources in order:
    1. Cached processed data (Parquet)
    2. scikit-uplift fetch_criteo
    3. Synthetic data generation (fallback)
    
    Args:
        sample_size: Number of rows to sample (default: 500k)
        random_seed: Random seed for reproducibility
        use_synthetic: If True, skip real data and use synthetic
        
    Returns:
        Polars DataFrame with sampled data
    """
    console_log("load_raw_data", f"Loading data with sample_size={sample_size:,}")
    
    # Option 1: Check for cached raw data
    cached_path = RAW_DATA_DIR / "criteo_sample.parquet"
    if cached_path.exists() and not use_synthetic:
        console_log("load_raw_data", f"Loading from cache: {cached_path}")
        df = pl.read_parquet(cached_path)
        if len(df) >= sample_size:
            return df.sample(n=sample_size, seed=random_seed)
        return df
    
    # Option 2: Try scikit-uplift (real data)
    if not use_synthetic:
        df = load_criteo_with_sklift(sample_size)
        if df is not None:
            # Cache for future use
            RAW_DATA_DIR.mkdir(parents=True, exist_ok=True)
            df.write_parquet(cached_path)
            console_log("load_raw_data", f"Cached to {cached_path}")
            return df
    
    # Option 3: Generate synthetic data
    console_log("load_raw_data", "Using synthetic data generation")
    df = generate_synthetic_uplift_data(n_samples=sample_size, random_seed=random_seed)
    
    # Cache synthetic data
    RAW_DATA_DIR.mkdir(parents=True, exist_ok=True)
    df.write_parquet(cached_path)
    
    return df


def preprocess_data(
    df: pl.DataFrame,
    target_col: str = TARGET_COL,
) -> pl.DataFrame:
    """
    Preprocess the data for modeling.
    
    - Rename columns if needed
    - Handle missing values
    - Feature engineering (if any)
    
    Args:
        df: Raw DataFrame
        target_col: Target column to use ('conversion' or 'visit')
        
    Returns:
        Preprocessed DataFrame
    """
    console_log("preprocess_data", f"Starting preprocessing with target_col={target_col}")
    
    # Ensure column names are correct
    expected_cols = FEATURE_COLS + [TREATMENT_COL, "visit", "conversion"]
    actual_cols = df.columns
    
    console_log("preprocess_data", f"Columns in data: {actual_cols}")
    
    # Check for missing values
    null_counts = df.null_count()
    console_log("preprocess_data", f"Null counts: {null_counts}")
    
    # Fill any missing values (Criteo dataset is typically clean)
    df = df.fill_null(0)
    
    # Select relevant columns
    selected_cols = FEATURE_COLS + [TREATMENT_COL, target_col]
    df = df.select(selected_cols)
    
    # Rename target column to 'target' for consistency
    # REMOVED: df = df.rename({target_col: "target"}) - Keeping original name as per config
    
    console_log("preprocess_data", f"Preprocessing complete. Shape: {df.shape}")
    logger.info(f"Preprocessing complete. Shape: {df.shape}")
    
    return df


def split_data(
    df: pl.DataFrame,
    test_size: float = TEST_SIZE,
    random_seed: int = RANDOM_SEED,
) -> Tuple[pl.DataFrame, pl.DataFrame]:
    """
    Split data into train and test sets.
    
    Args:
        df: Preprocessed DataFrame
        test_size: Fraction for test set
        random_seed: Random seed for reproducibility
        
    Returns:
        Tuple of (train_df, test_df)
    """
    console_log("split_data", f"Splitting data with test_size={test_size}")
    
    n_total = len(df)
    n_test = int(n_total * test_size)
    n_train = n_total - n_test
    
    # Shuffle and split
    df_shuffled = df.sample(fraction=1.0, seed=random_seed)
    
    train_df = df_shuffled.head(n_train)
    test_df = df_shuffled.tail(n_test)
    
    console_log("split_data", f"Train: {len(train_df):,}, Test: {len(test_df):,}")
    logger.info(f"Train: {len(train_df):,}, Test: {len(test_df):,}")
    
    return train_df, test_df


def save_processed_data(
    train_df: pl.DataFrame,
    test_df: pl.DataFrame,
    output_dir: Path = PROCESSED_DATA_DIR,
) -> Tuple[Path, Path]:
    """
    Save processed data as Parquet files for efficient loading.
    
    Args:
        train_df: Training DataFrame
        test_df: Test DataFrame
        output_dir: Directory to save files
        
    Returns:
        Tuple of (train_path, test_path)
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    
    train_path = output_dir / "train.parquet"
    test_path = output_dir / "test.parquet"
    
    console_log("save_processed_data", f"Saving train data to {train_path}")
    train_df.write_parquet(train_path)
    
    console_log("save_processed_data", f"Saving test data to {test_path}")
    test_df.write_parquet(test_path)
    
    logger.info(f"Saved processed data to {output_dir}")
    
    return train_path, test_path


def load_processed_data(
    data_dir: Path = PROCESSED_DATA_DIR,
) -> Tuple[pl.DataFrame, pl.DataFrame]:
    """
    Load processed data from Parquet files.
    
    Args:
        data_dir: Directory containing processed files
        
    Returns:
        Tuple of (train_df, test_df)
    """
    train_path = data_dir / "train.parquet"
    test_path = data_dir / "test.parquet"
    
    console_log("load_processed_data", f"Loading from {data_dir}")
    
    train_df = pl.read_parquet(train_path)
    test_df = pl.read_parquet(test_path)
    
    console_log("load_processed_data", f"Loaded Train: {len(train_df):,}, Test: {len(test_df):,}")
    
    return train_df, test_df


# =============================================================================
# MAIN EXECUTION (for testing)
# =============================================================================
if __name__ == "__main__":
    print("=" * 60)
    print("Data Loader Test Run")
    print("=" * 60)
    
    # Step 1: Load raw data (will download if not exists)
    raw_df = load_raw_data(sample_size=500_000)
    print(f"\nRaw data info:")
    print(raw_df.describe())
    
    # Step 2: Preprocess
    processed_df = preprocess_data(raw_df)
    print(f"\nProcessed data info:")
    print(processed_df.head())
    
    # Step 3: Split
    train_df, test_df = split_data(processed_df)
    
    # Step 4: Save
    save_processed_data(train_df, test_df)
    
    print("\n" + "=" * 60)
    print("Data loading pipeline complete!")
    print("=" * 60)
