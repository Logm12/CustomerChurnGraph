"""
Explainability Module
=====================
Provides SHAP-based explanations for uplift model predictions.
Helps understand WHY a customer belongs to a specific segment.
"""
from pathlib import Path
from typing import Optional, List, Dict, Any, Union
import numpy as np
import polars as pl
import matplotlib.pyplot as plt

try:
    import shap
    SHAP_AVAILABLE = True
except ImportError:
    SHAP_AVAILABLE = False
    print("[WARNING] SHAP not installed. Some features will be unavailable.")

from .config import FEATURE_COLS, get_logger

logger = get_logger(__name__)


def console_log(func_name: str, message: str) -> None:
    """Helper function for console logging with function context."""
    print(f"[{func_name}] {message}")


class UpliftExplainer:
    """
    SHAP-based explainer for uplift models.
    
    For T-Learner: Explains the treatment model predictions.
    For S-Learner: Explains the full model predictions.
    """
    
    def __init__(self, model: Any, feature_names: List[str] = FEATURE_COLS):
        """
        Initialize the explainer.
        
        Args:
            model: Trained uplift model (TLearner or SLearner)
            feature_names: Names of features for display
        """
        self.model = model
        self.feature_names = feature_names
        self.explainer: Optional[shap.Explainer] = None
        self.shap_values: Optional[np.ndarray] = None
        
        console_log("UpliftExplainer.__init__", f"Initialized with {len(feature_names)} features")
    
    def fit(self, X_background: np.ndarray, max_samples: int = 100) -> "UpliftExplainer":
        """
        Fit the SHAP explainer with background data.
        
        Args:
            X_background: Background dataset for SHAP
            max_samples: Max samples for background (memory optimization)
            
        Returns:
            self
        """
        if not SHAP_AVAILABLE:
            console_log("UpliftExplainer.fit", "SHAP not available, skipping")
            return self
        
        console_log("UpliftExplainer.fit", f"Fitting explainer with {len(X_background)} background samples")
        
        # Sample if too large
        if len(X_background) > max_samples:
            indices = np.random.choice(len(X_background), max_samples, replace=False)
            X_background = X_background[indices]
        
        # Get the underlying model for SHAP
        # For T-Learner, we explain the treatment model
        if hasattr(self.model, 'model_treatment'):
            base_model = self.model.model_treatment.model
        elif hasattr(self.model, 'model'):
            base_model = self.model.model.model
        else:
            raise ValueError("Unknown model structure")
        
        # Create TreeExplainer for LightGBM
        self.explainer = shap.TreeExplainer(base_model, X_background)
        
        console_log("UpliftExplainer.fit", "Explainer fitted successfully")
        return self
    
    def explain(self, X: np.ndarray) -> np.ndarray:
        """
        Calculate SHAP values for given samples.
        
        Args:
            X: Feature matrix to explain
            
        Returns:
            SHAP values array
        """
        if not SHAP_AVAILABLE or self.explainer is None:
            console_log("UpliftExplainer.explain", "SHAP not available or explainer not fitted")
            return np.zeros((len(X), len(self.feature_names)))
        
        console_log("UpliftExplainer.explain", f"Calculating SHAP values for {len(X)} samples")
        
        self.shap_values = self.explainer.shap_values(X)
        
        # Handle binary classification output
        if isinstance(self.shap_values, list):
            self.shap_values = self.shap_values[1]  # Use positive class
        
        console_log("UpliftExplainer.explain", f"SHAP values shape: {self.shap_values.shape}")
        
        return self.shap_values
    
    def get_individual_explanation(
        self, 
        idx: int, 
        X: np.ndarray,
        shap_values: Optional[np.ndarray] = None,
    ) -> Dict[str, Any]:
        """
        Get detailed explanation for a single customer.
        
        Args:
            idx: Index of the customer
            X: Feature matrix
            shap_values: SHAP values (if already computed)
            
        Returns:
            Dictionary with feature contributions
        """
        console_log("get_individual_explanation", f"Explaining customer at index {idx}")
        
        if shap_values is None:
            if self.shap_values is None:
                shap_values = self.explain(X)
            else:
                shap_values = self.shap_values
        
        # Get SHAP values for this customer
        customer_shap = shap_values[idx]
        customer_features = X[idx]
        
        # Create feature contribution list
        contributions = []
        for i, (name, value, shap_val) in enumerate(
            zip(self.feature_names, customer_features, customer_shap)
        ):
            contributions.append({
                "feature": name,
                "value": float(value),
                "shap_value": float(shap_val),
                "contribution": "positive" if shap_val > 0 else "negative",
            })
        
        # Sort by absolute SHAP value
        contributions.sort(key=lambda x: abs(x["shap_value"]), reverse=True)
        
        explanation = {
            "customer_index": idx,
            "base_value": float(self.explainer.expected_value) if self.explainer else 0,
            "prediction_contribution": float(customer_shap.sum()),
            "top_factors": contributions[:5],
            "all_factors": contributions,
        }
        
        console_log("get_individual_explanation", 
                   f"Top factor: {contributions[0]['feature']} ({contributions[0]['shap_value']:.4f})")
        
        return explanation
    
    def plot_force(
        self, 
        idx: int, 
        X: np.ndarray,
        save_path: Optional[Path] = None,
    ) -> None:
        """
        Create a SHAP force plot for a single customer.
        
        Args:
            idx: Customer index
            X: Feature matrix
            save_path: Optional path to save the plot
        """
        if not SHAP_AVAILABLE or self.explainer is None:
            console_log("plot_force", "SHAP not available")
            return
        
        console_log("plot_force", f"Creating force plot for customer {idx}")
        
        if self.shap_values is None:
            self.explain(X)
        
        # Create force plot
        shap.force_plot(
            self.explainer.expected_value,
            self.shap_values[idx],
            X[idx],
            feature_names=self.feature_names,
            matplotlib=True,
            show=False,
        )
        
        if save_path:
            plt.savefig(save_path, bbox_inches="tight", dpi=150)
            console_log("plot_force", f"Saved to {save_path}")
        
        plt.close()
    
    def plot_summary(
        self, 
        X: np.ndarray,
        save_path: Optional[Path] = None,
    ) -> None:
        """
        Create a SHAP summary plot (global feature importance).
        
        Args:
            X: Feature matrix
            save_path: Optional path to save the plot
        """
        if not SHAP_AVAILABLE or self.explainer is None:
            console_log("plot_summary", "SHAP not available")
            return
        
        console_log("plot_summary", f"Creating summary plot for {len(X)} samples")
        
        if self.shap_values is None:
            self.explain(X)
        
        # Create summary plot
        plt.figure(figsize=(10, 6))
        shap.summary_plot(
            self.shap_values,
            X,
            feature_names=self.feature_names,
            show=False,
        )
        
        if save_path:
            plt.savefig(save_path, bbox_inches="tight", dpi=150)
            console_log("plot_summary", f"Saved to {save_path}")
        
        plt.close()
    
    def get_feature_importance(self) -> Dict[str, float]:
        """
        Get global feature importance based on mean absolute SHAP values.
        
        Returns:
            Dictionary mapping feature names to importance scores
        """
        if self.shap_values is None:
            console_log("get_feature_importance", "No SHAP values computed yet")
            return {}
        
        # Calculate mean absolute SHAP value per feature
        importance = np.abs(self.shap_values).mean(axis=0)
        
        # Create sorted dictionary
        importance_dict = {
            name: float(imp) 
            for name, imp in sorted(
                zip(self.feature_names, importance),
                key=lambda x: x[1],
                reverse=True
            )
        }
        
        console_log("get_feature_importance", 
                   f"Top feature: {list(importance_dict.keys())[0]}")
        
        return importance_dict


def generate_explanation_report(
    df: pl.DataFrame,
    X: np.ndarray,
    model: Any,
    customer_ids: List[int],
    output_dir: Optional[Path] = None,
) -> List[Dict]:
    """
    Generate explanation reports for multiple customers.
    
    Args:
        df: Customer DataFrame with segments
        X: Feature matrix
        model: Trained uplift model
        customer_ids: List of customer indices to explain
        output_dir: Directory to save plots
        
    Returns:
        List of explanation dictionaries
    """
    console_log("generate_explanation_report", f"Generating reports for {len(customer_ids)} customers")
    
    # Initialize explainer
    explainer = UpliftExplainer(model)
    explainer.fit(X)
    explainer.explain(X)
    
    reports = []
    
    for idx in customer_ids:
        # Get individual explanation
        explanation = explainer.get_individual_explanation(idx, X)
        
        # Add customer info from DataFrame
        if "segment" in df.columns:
            explanation["segment"] = df["segment"][idx]
        if "uplift_score" in df.columns:
            explanation["uplift_score"] = float(df["uplift_score"][idx])
        
        # Save plot if output directory provided
        if output_dir:
            output_dir.mkdir(parents=True, exist_ok=True)
            explainer.plot_force(idx, X, output_dir / f"customer_{idx}_force.png")
        
        reports.append(explanation)
    
    console_log("generate_explanation_report", f"Generated {len(reports)} reports")
    
    return reports


# =============================================================================
# MAIN EXECUTION (for testing)
# =============================================================================
if __name__ == "__main__":
    print("=" * 60)
    print("Explainability Module Test")
    print("=" * 60)
    
    if not SHAP_AVAILABLE:
        print("SHAP not installed. Skipping test.")
    else:
        # Mock test
        print("SHAP is available. Full test requires trained model.")
    
    print("\n" + "=" * 60)
    print("Explainability test complete!")
    print("=" * 60)
