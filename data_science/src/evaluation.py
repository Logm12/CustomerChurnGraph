"""
Evaluation Metrics Module
=========================
Implements metrics specific to Uplift Modeling:
- Qini Curve
- Qini Coefficient
- Uplift by Decile
- Cumulative Gains
"""
from typing import Tuple, Optional
import numpy as np
import polars as pl
import matplotlib.pyplot as plt
from sklearn.metrics import auc

from .config import get_logger

logger = get_logger(__name__)


def console_log(func_name: str, message: str) -> None:
    """Helper function for console logging with function context."""
    print(f"[{func_name}] {message}")


def qini_curve(
    y_true: np.ndarray,
    uplift: np.ndarray,
    treatment: np.ndarray,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Calculate the Qini curve for uplift model evaluation.
    
    The Qini curve plots the cumulative incremental gains (treatment - control)
    as a function of the fraction of population treated, when ranked by uplift.
    
    Args:
        y_true: True outcomes
        uplift: Predicted uplift scores
        treatment: Treatment indicator (0 or 1)
        
    Returns:
        Tuple of (x_values, y_values) for the curve
    """
    console_log("qini_curve", f"Computing Qini curve for {len(y_true)} samples")
    
    # Sort by predicted uplift (descending)
    order = np.argsort(uplift)[::-1]
    y_true = y_true[order]
    treatment = treatment[order]
    
    n = len(y_true)
    n_treatment = treatment.sum()
    n_control = n - n_treatment
    
    # Calculate cumulative gains
    y_treated = y_true * treatment
    y_control = y_true * (1 - treatment)
    
    cum_treated = np.cumsum(y_treated)
    cum_control = np.cumsum(y_control)
    cum_treatment = np.cumsum(treatment)
    cum_control_n = np.arange(1, n + 1) - cum_treatment
    
    # Avoid division by zero
    cum_control_n = np.maximum(cum_control_n, 1)
    cum_treatment = np.maximum(cum_treatment, 1)
    
    # Qini curve y-values: Incremental gains
    qini_y = cum_treated - cum_control * (cum_treatment / cum_control_n)
    
    # X-values: Fraction of population
    qini_x = np.arange(1, n + 1) / n
    
    # Add origin point
    qini_x = np.insert(qini_x, 0, 0)
    qini_y = np.insert(qini_y, 0, 0)
    
    console_log("qini_curve", f"Curve computed with {len(qini_x)} points")
    
    return qini_x, qini_y


def qini_coefficient(
    y_true: np.ndarray,
    uplift: np.ndarray,
    treatment: np.ndarray,
) -> float:
    """
    Calculate the Qini coefficient (area under Qini curve).
    
    Higher is better. A random model has Qini = 0.
    
    Args:
        y_true: True outcomes
        uplift: Predicted uplift scores
        treatment: Treatment indicator
        
    Returns:
        Qini coefficient
    """
    console_log("qini_coefficient", "Computing Qini coefficient")
    
    qini_x, qini_y = qini_curve(y_true, uplift, treatment)
    
    # Area under Qini curve
    auqc = auc(qini_x, qini_y)
    
    # Normalize by the perfect model (optional)
    # For simplicity, we return the raw area
    
    console_log("qini_coefficient", f"Qini coefficient: {auqc:.4f}")
    
    return auqc


def uplift_by_decile(
    y_true: np.ndarray,
    uplift: np.ndarray,
    treatment: np.ndarray,
    n_bins: int = 10,
) -> pl.DataFrame:
    """
    Calculate average uplift by decile.
    
    Useful for understanding model calibration and business impact.
    
    Args:
        y_true: True outcomes
        uplift: Predicted uplift scores
        treatment: Treatment indicator
        n_bins: Number of bins (default 10 for deciles)
        
    Returns:
        DataFrame with decile statistics
    """
    console_log("uplift_by_decile", f"Computing uplift by {n_bins} bins")
    
    # Create decile bins based on predicted uplift
    deciles = np.quantile(uplift, np.linspace(0, 1, n_bins + 1))
    decile_labels = np.digitize(uplift, deciles[:-1])
    decile_labels = np.clip(decile_labels, 1, n_bins)
    
    results = []
    
    for d in range(1, n_bins + 1):
        mask = decile_labels == d
        
        y_d = y_true[mask]
        t_d = treatment[mask]
        u_d = uplift[mask]
        
        n_total = mask.sum()
        n_treatment = t_d.sum()
        n_control = n_total - n_treatment
        
        # Calculate actual uplift in this decile
        if n_treatment > 0 and n_control > 0:
            actual_uplift = y_d[t_d == 1].mean() - y_d[t_d == 0].mean()
        else:
            actual_uplift = 0
        
        results.append({
            "decile": d,
            "n_samples": int(n_total),
            "n_treatment": int(n_treatment),
            "n_control": int(n_control),
            "avg_predicted_uplift": float(u_d.mean()),
            "actual_uplift": float(actual_uplift),
            "conversion_rate_treatment": float(y_d[t_d == 1].mean()) if n_treatment > 0 else 0,
            "conversion_rate_control": float(y_d[t_d == 0].mean()) if n_control > 0 else 0,
        })
    
    df = pl.DataFrame(results)
    
    console_log("uplift_by_decile", f"Computed stats for {n_bins} deciles")
    
    return df


def plot_qini_curve(
    y_true: np.ndarray,
    uplift: np.ndarray,
    treatment: np.ndarray,
    model_name: str = "Model",
    save_path: Optional[str] = None,
) -> None:
    """
    Plot the Qini curve with random baseline.
    
    Args:
        y_true: True outcomes
        uplift: Predicted uplift scores
        treatment: Treatment indicator
        model_name: Name for legend
        save_path: Optional path to save figure
    """
    console_log("plot_qini_curve", "Creating Qini curve plot")
    
    qini_x, qini_y = qini_curve(y_true, uplift, treatment)
    
    # Random baseline (diagonal)
    random_y = np.linspace(0, qini_y[-1], len(qini_x))
    
    plt.figure(figsize=(10, 6))
    plt.plot(qini_x, qini_y, label=f"{model_name} (AUC={auc(qini_x, qini_y):.4f})", linewidth=2)
    plt.plot(qini_x, random_y, "--", label="Random", color="gray", linewidth=1)
    plt.fill_between(qini_x, qini_y, random_y, alpha=0.2)
    
    plt.xlabel("Fraction of Population Targeted", fontsize=12)
    plt.ylabel("Cumulative Incremental Gains", fontsize=12)
    plt.title("Qini Curve - Uplift Model Evaluation", fontsize=14)
    plt.legend(loc="lower right")
    plt.grid(True, alpha=0.3)
    
    if save_path:
        plt.savefig(save_path, bbox_inches="tight", dpi=150)
        console_log("plot_qini_curve", f"Saved to {save_path}")
    
    plt.close()


def plot_uplift_by_decile(
    df: pl.DataFrame,
    save_path: Optional[str] = None,
) -> None:
    """
    Plot uplift by decile (predicted vs actual).
    
    Args:
        df: DataFrame from uplift_by_decile function
        save_path: Optional path to save figure
    """
    console_log("plot_uplift_by_decile", "Creating decile plot")
    
    fig, ax = plt.subplots(figsize=(12, 6))
    
    x = df["decile"].to_numpy()
    width = 0.35
    
    ax.bar(x - width/2, df["avg_predicted_uplift"].to_numpy(), width, 
           label="Predicted Uplift", color="steelblue", alpha=0.8)
    ax.bar(x + width/2, df["actual_uplift"].to_numpy(), width, 
           label="Actual Uplift", color="coral", alpha=0.8)
    
    ax.set_xlabel("Decile (1=Highest Predicted Uplift)", fontsize=12)
    ax.set_ylabel("Uplift", fontsize=12)
    ax.set_title("Uplift by Decile - Model Calibration", fontsize=14)
    ax.set_xticks(x)
    ax.legend()
    ax.grid(True, alpha=0.3, axis="y")
    ax.axhline(y=0, color="black", linestyle="-", linewidth=0.5)
    
    if save_path:
        plt.savefig(save_path, bbox_inches="tight", dpi=150)
        console_log("plot_uplift_by_decile", f"Saved to {save_path}")
    
    plt.close()


def evaluate_model(
    y_true: np.ndarray,
    uplift: np.ndarray,
    treatment: np.ndarray,
    model_name: str = "Uplift Model",
    output_dir: Optional[str] = None,
) -> dict:
    """
    Comprehensive model evaluation.
    
    Args:
        y_true: True outcomes
        uplift: Predicted uplift scores
        treatment: Treatment indicator
        model_name: Name for plots
        output_dir: Directory to save plots
        
    Returns:
        Dictionary with all metrics
    """
    console_log("evaluate_model", f"Evaluating {model_name}")
    
    # Calculate metrics
    qini = qini_coefficient(y_true, uplift, treatment)
    decile_df = uplift_by_decile(y_true, uplift, treatment)
    
    # Generate plots if output directory provided
    if output_dir:
        from pathlib import Path
        Path(output_dir).mkdir(parents=True, exist_ok=True)
        
        plot_qini_curve(y_true, uplift, treatment, model_name, 
                       f"{output_dir}/qini_curve.png")
        plot_uplift_by_decile(decile_df, f"{output_dir}/uplift_deciles.png")
    
    results = {
        "model_name": model_name,
        "qini_coefficient": qini,
        "n_samples": len(y_true),
        "treatment_rate": treatment.mean(),
        "conversion_rate": y_true.mean(),
        "avg_predicted_uplift": uplift.mean(),
        "decile_stats": decile_df.to_dicts(),
    }
    
    console_log("evaluate_model", f"Evaluation complete. Qini: {qini:.4f}")
    
    return results


# =============================================================================
# MAIN EXECUTION (for testing)
# =============================================================================
if __name__ == "__main__":
    print("=" * 60)
    print("Evaluation Metrics Test")
    print("=" * 60)
    
    # Create mock data
    np.random.seed(42)
    n = 1000
    
    treatment = np.random.binomial(1, 0.5, n)
    # Simulate uplift effect
    base_prob = np.random.rand(n) * 0.3
    uplift_true = np.random.randn(n) * 0.1
    
    y_prob = base_prob + treatment * uplift_true
    y_true = (y_prob > 0.3).astype(int)
    
    # Mock predictions
    uplift_pred = uplift_true + np.random.randn(n) * 0.05
    
    # Test Qini coefficient
    qini = qini_coefficient(y_true, uplift_pred, treatment)
    print(f"\nQini Coefficient: {qini:.4f}")
    
    # Test decile analysis
    deciles = uplift_by_decile(y_true, uplift_pred, treatment)
    print(f"\nDecile Analysis:\n{deciles}")
    
    print("\n" + "=" * 60)
    print("Evaluation test complete!")
    print("=" * 60)
