"""
Uplift Modeling Module
======================
Implements S-Learner and T-Learner meta-learner approaches for 
Uplift/Treatment Effect estimation using LightGBM as the base learner.
"""
import pickle
from pathlib import Path
from typing import Tuple, Optional, Dict, Any
import numpy as np
import polars as pl
from sklearn.model_selection import cross_val_score
import lightgbm as lgb

from .config import (
    LGBM_PARAMS,
    MODELS_DIR,
    FEATURE_COLS,
    TREATMENT_COL,
    RANDOM_SEED,
    get_logger,
)

logger = get_logger(__name__)


def console_log(func_name: str, message: str) -> None:
    """Helper function for console logging with function context."""
    print(f"[{func_name}] {message}")


class BaseLearner:
    """
    Wrapper for LightGBM classifier with optimized parameters.
    """
    
    def __init__(self, params: Optional[Dict[str, Any]] = None, name: str = "base"):
        """
        Initialize the base learner.
        
        Args:
            params: LightGBM parameters. Uses defaults from config if None.
            name: Name for logging purposes.
        """
        self.params = params or LGBM_PARAMS.copy()
        self.name = name
        self.model: Optional[lgb.LGBMClassifier] = None
        
        console_log("BaseLearner.__init__", f"Initialized {name} with params: {list(self.params.keys())}")
    
    def fit(self, X: np.ndarray, y: np.ndarray) -> "BaseLearner":
        """
        Train the model.
        
        Args:
            X: Feature matrix
            y: Target vector
            
        Returns:
            self
        """
        console_log(f"BaseLearner.fit ({self.name})", f"Training on shape: {X.shape}")
        
        self.model = lgb.LGBMClassifier(**self.params)
        self.model.fit(X, y, eval_metric="auc")
        
        console_log(f"BaseLearner.fit ({self.name})", "Training complete")
        return self
    
    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        """
        Predict probability of positive class.
        
        Args:
            X: Feature matrix
            
        Returns:
            Probabilities for positive class
        """
        if self.model is None:
            raise ValueError("Model not trained. Call fit() first.")
        
        proba = self.model.predict_proba(X)[:, 1]
        console_log(f"BaseLearner.predict_proba ({self.name})", f"Predicted {len(proba)} samples")
        return proba
    
    def save(self, path: Path) -> None:
        """Save model to disk."""
        with open(path, "wb") as f:
            pickle.dump(self.model, f)
        console_log(f"BaseLearner.save ({self.name})", f"Saved to {path}")
    
    def load(self, path: Path) -> None:
        """Load model from disk."""
        with open(path, "rb") as f:
            self.model = pickle.load(f)
        console_log(f"BaseLearner.load ({self.name})", f"Loaded from {path}")


class TLearner:
    """
    T-Learner (Two-Model) approach for Uplift Modeling.
    
    Trains separate models for treatment and control groups:
    - Model 0 (control): P(Y=1 | X, T=0)
    - Model 1 (treatment): P(Y=1 | X, T=1)
    - Uplift = Model1(X) - Model0(X)
    """
    
    def __init__(self, params: Optional[Dict[str, Any]] = None):
        """
        Initialize T-Learner.
        
        Args:
            params: LightGBM parameters for both models.
        """
        self.model_control = BaseLearner(params, name="control")
        self.model_treatment = BaseLearner(params, name="treatment")
        self.is_fitted = False
        
        console_log("TLearner.__init__", "Initialized T-Learner with 2 models")
    
    def fit(
        self, 
        X: np.ndarray, 
        y: np.ndarray, 
        treatment: np.ndarray
    ) -> "TLearner":
        """
        Train both models on their respective groups.
        
        Args:
            X: Feature matrix
            y: Target vector
            treatment: Treatment indicator (0 or 1)
            
        Returns:
            self
        """
        console_log("TLearner.fit", f"Training on {len(y)} samples")
        
        # Split data by treatment assignment
        mask_control = treatment == 0
        mask_treatment = treatment == 1
        
        X_control, y_control = X[mask_control], y[mask_control]
        X_treatment, y_treatment = X[mask_treatment], y[mask_treatment]
        
        console_log("TLearner.fit", f"Control group: {len(y_control)}, Treatment group: {len(y_treatment)}")
        
        # Train both models
        self.model_control.fit(X_control, y_control)
        self.model_treatment.fit(X_treatment, y_treatment)
        
        self.is_fitted = True
        console_log("TLearner.fit", "T-Learner training complete")
        
        return self
    
    def predict_uplift(self, X: np.ndarray) -> np.ndarray:
        """
        Predict uplift scores (CATE - Conditional Average Treatment Effect).
        
        Args:
            X: Feature matrix
            
        Returns:
            Uplift scores: P(Y=1|X,T=1) - P(Y=1|X,T=0)
        """
        if not self.is_fitted:
            raise ValueError("Model not trained. Call fit() first.")
        
        console_log("TLearner.predict_uplift", f"Predicting uplift for {len(X)} samples")
        
        p_control = self.model_control.predict_proba(X)
        p_treatment = self.model_treatment.predict_proba(X)
        
        uplift = p_treatment - p_control
        
        console_log("TLearner.predict_uplift", 
                   f"Uplift stats - Mean: {uplift.mean():.4f}, Std: {uplift.std():.4f}")
        
        return uplift
    
    def predict_propensity(self, X: np.ndarray) -> np.ndarray:
        """
        Predict baseline propensity (control group probability).
        
        Args:
            X: Feature matrix
            
        Returns:
            Propensity scores (probability without treatment)
        """
        return self.model_control.predict_proba(X)
    
    def save(self, save_dir: Path = MODELS_DIR) -> None:
        """Save both models to disk."""
        save_dir.mkdir(parents=True, exist_ok=True)
        
        self.model_control.save(save_dir / "t_learner_control.pkl")
        self.model_treatment.save(save_dir / "t_learner_treatment.pkl")
        
        console_log("TLearner.save", f"Saved T-Learner models to {save_dir}")
    
    def load(self, load_dir: Path = MODELS_DIR) -> None:
        """Load both models from disk."""
        self.model_control.load(load_dir / "t_learner_control.pkl")
        self.model_treatment.load(load_dir / "t_learner_treatment.pkl")
        self.is_fitted = True
        
        console_log("TLearner.load", f"Loaded T-Learner models from {load_dir}")


class SLearner:
    """
    S-Learner (Single-Model) approach for Uplift Modeling.
    
    Trains a single model with treatment as a feature:
    - Model: P(Y=1 | X, T)
    - Uplift = Model(X, T=1) - Model(X, T=0)
    """
    
    def __init__(self, params: Optional[Dict[str, Any]] = None):
        """
        Initialize S-Learner.
        
        Args:
            params: LightGBM parameters.
        """
        self.model = BaseLearner(params, name="s_learner")
        self.is_fitted = False
        
        console_log("SLearner.__init__", "Initialized S-Learner with 1 model")
    
    def fit(
        self, 
        X: np.ndarray, 
        y: np.ndarray, 
        treatment: np.ndarray
    ) -> "SLearner":
        """
        Train the model with treatment as a feature.
        
        Args:
            X: Feature matrix
            y: Target vector
            treatment: Treatment indicator (0 or 1)
            
        Returns:
            self
        """
        console_log("SLearner.fit", f"Training on {len(y)} samples")
        
        # Add treatment as a feature
        X_with_treatment = np.column_stack([X, treatment])
        
        console_log("SLearner.fit", f"Features shape with treatment: {X_with_treatment.shape}")
        
        self.model.fit(X_with_treatment, y)
        self.is_fitted = True
        
        console_log("SLearner.fit", "S-Learner training complete")
        
        return self
    
    def predict_uplift(self, X: np.ndarray) -> np.ndarray:
        """
        Predict uplift scores.
        
        Args:
            X: Feature matrix (without treatment column)
            
        Returns:
            Uplift scores
        """
        if not self.is_fitted:
            raise ValueError("Model not trained. Call fit() first.")
        
        console_log("SLearner.predict_uplift", f"Predicting uplift for {len(X)} samples")
        
        # Predict with T=0 (control)
        X_control = np.column_stack([X, np.zeros(len(X))])
        p_control = self.model.predict_proba(X_control)
        
        # Predict with T=1 (treatment)
        X_treatment = np.column_stack([X, np.ones(len(X))])
        p_treatment = self.model.predict_proba(X_treatment)
        
        uplift = p_treatment - p_control
        
        console_log("SLearner.predict_uplift", 
                   f"Uplift stats - Mean: {uplift.mean():.4f}, Std: {uplift.std():.4f}")
        
        return uplift
    
    def predict_propensity(self, X: np.ndarray) -> np.ndarray:
        """
        Predict baseline propensity (control group probability).
        
        Args:
            X: Feature matrix
            
        Returns:
            Propensity scores
        """
        X_control = np.column_stack([X, np.zeros(len(X))])
        return self.model.predict_proba(X_control)
    
    def save(self, save_dir: Path = MODELS_DIR) -> None:
        """Save model to disk."""
        save_dir.mkdir(parents=True, exist_ok=True)
        self.model.save(save_dir / "s_learner.pkl")
        console_log("SLearner.save", f"Saved S-Learner to {save_dir}")
    
    def load(self, load_dir: Path = MODELS_DIR) -> None:
        """Load model from disk."""
        self.model.load(load_dir / "s_learner.pkl")
        self.is_fitted = True
        console_log("SLearner.load", f"Loaded S-Learner from {load_dir}")


def train_uplift_model(
    df: pl.DataFrame,
    model_type: str = "T-Learner",
    feature_cols: list = FEATURE_COLS,
    treatment_col: str = TREATMENT_COL,
    target_col: str = "target",
) -> Tuple[Any, np.ndarray]:
    """
    High-level function to train an uplift model.
    
    Args:
        df: Polars DataFrame with features, treatment, and target
        model_type: "T-Learner" or "S-Learner"
        feature_cols: List of feature column names
        treatment_col: Name of treatment indicator column
        target_col: Name of target column
        
    Returns:
        Tuple of (trained model, uplift scores)
    """
    console_log("train_uplift_model", f"Training {model_type}")
    
    # Extract arrays from Polars DataFrame
    X = df.select(feature_cols).to_numpy()
    y = df.select(target_col).to_numpy().ravel()
    treatment = df.select(treatment_col).to_numpy().ravel()
    
    console_log("train_uplift_model", f"Data shapes - X: {X.shape}, y: {y.shape}, T: {treatment.shape}")
    
    # Initialize model
    if model_type == "T-Learner":
        model = TLearner()
    elif model_type == "S-Learner":
        model = SLearner()
    else:
        raise ValueError(f"Unknown model type: {model_type}")
    
    # Train
    model.fit(X, y, treatment)
    
    # Predict uplift
    uplift_scores = model.predict_uplift(X)
    
    console_log("train_uplift_model", f"Training complete. Uplift range: [{uplift_scores.min():.4f}, {uplift_scores.max():.4f}]")
    
    return model, uplift_scores


# =============================================================================
# MAIN EXECUTION (for testing)
# =============================================================================
if __name__ == "__main__":
    import sys
    sys.path.insert(0, str(Path(__file__).parent.parent))
    
    from src.data_loader import load_raw_data, preprocess_data, split_data
    
    print("=" * 60)
    print("Uplift Model Test Run")
    print("=" * 60)
    
    # Load sample data
    raw_df = load_raw_data(sample_size=10_000)  # Small sample for testing
    processed_df = preprocess_data(raw_df)
    train_df, test_df = split_data(processed_df)
    
    # Train T-Learner
    print("\n--- Training T-Learner ---")
    t_model, t_uplift = train_uplift_model(train_df, model_type="T-Learner")
    
    # Train S-Learner
    print("\n--- Training S-Learner ---")
    s_model, s_uplift = train_uplift_model(train_df, model_type="S-Learner")
    
    print("\n" + "=" * 60)
    print("Uplift modeling complete!")
    print("=" * 60)
