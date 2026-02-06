"""
Main Pipeline Script
====================
Orchestrates the entire data science workflow:
1. Data Loading & Preprocessing
2. Uplift Model Training
3. Customer Segmentation
4. Model Evaluation
5. Explainability Reports
"""
import os
import argparse
from pathlib import Path
from typing import Optional
import numpy as np
import polars as pl
import mlflow
from src.data_validator import validate_data
from src.causal_discovery import CausalGraphLearner

from src.config import (
    SAMPLE_SIZE,
    PROCESSED_DATA_DIR,
    MODELS_DIR,
    FEATURE_COLS,
    TREATMENT_COL,
    get_logger,
)
from src.data_loader import (
    load_raw_data,
    preprocess_data,
    split_data,
    save_processed_data,
    load_processed_data,
)
from src.uplift_model import TLearner, SLearner, train_uplift_model
from src.segmentation import (
    segment_customers,
    get_segment_statistics,
    calculate_expected_roi,
    prioritize_customers,
)
from src.evaluation import evaluate_model
from src.explainability import UpliftExplainer, generate_explanation_report

logger = get_logger(__name__)


def console_log(step: str, message: str) -> None:
    """Helper function for console logging with step context."""
    print(f"\n{'='*60}")
    print(f"[STEP: {step}]")
    print(f"{message}")
    print("=" * 60)


def run_pipeline(
    sample_size: int = SAMPLE_SIZE,
    model_type: str = "T-Learner",
    skip_download: bool = False,
    output_dir: Optional[str] = None,
) -> dict:
    """
    Run the complete data science pipeline.
    
    Args:
        sample_size: Number of rows to sample from Criteo dataset
        model_type: "T-Learner" or "S-Learner"
        skip_download: If True, load from processed data
        output_dir: Directory for outputs (plots, reports)
        
    Returns:
        Dictionary with pipeline results
    """
    results = {}
    
    # Step 1: Data Loading
    console_log("1. DATA LOADING", f"Loading {sample_size:,} samples")
    
    if skip_download and (PROCESSED_DATA_DIR / "train.parquet").exists():
        print("Loading from processed data...")
        train_df, test_df = load_processed_data()
    else:
        print("Loading and preprocessing raw data...")
        raw_df = load_raw_data(sample_size=sample_size)
        
        # Step 1.1: Data Validation (Pandera)
        console_log("1.1 VALIDATION", "Validating data schema...")
        try:
            validate_data(raw_df)
            print("Data Validation Passed! ✅")
        except Exception as e:
            print("Data Validation Failed! ❌")
            raise e

        processed_df = preprocess_data(raw_df)
        train_df, test_df = split_data(processed_df)
        save_processed_data(train_df, test_df)
    
    print(f"Train: {len(train_df):,} | Test: {len(test_df):,}")
    results["data"] = {
        "train_size": len(train_df),
        "test_size": len(test_df),
    }

    # Setup MLflow
    # Use env var or default to local sqlite file
    tracking_uri = os.getenv("MLFLOW_TRACKING_URI", "sqlite:///mlflow.db")
    mlflow.set_tracking_uri(tracking_uri)
    mlflow.set_experiment("Customer_Retention_Uplift")
    
    with mlflow.start_run():
        mlflow.log_param("model_type", model_type)
        mlflow.log_param("sample_size", sample_size)
        
        # Step 1.2: Causal Discovery
        console_log("1.2 CAUSAL GRAPH", "Learning Causal Structure")
        learner = CausalGraphLearner()
        # Learn on a subset for speed
        # OPTIMIZATION: Reduced to 500 for rapid iteration (2000 was still too slow on CPU)
        learner.learn_structure(train_df, sample_size=500)
        
        # Export Graph
        graph_path = Path(output_dir or "outputs") / "causal_graph.json"
        graph_path.parent.mkdir(parents=True, exist_ok=True)
        learner.export_graph_json(graph_path)
        mlflow.log_artifact(str(graph_path))
        print(f"Causal Graph saved to {graph_path}")

        # Step 2: Model Training
        console_log("2. MODEL TRAINING", f"Training {model_type}")
        
        model, train_uplift = train_uplift_model(train_df, model_type=model_type)
        
        # Save model
        model.save(MODELS_DIR)
        print(f"Model saved to {MODELS_DIR}")
        
        results["model"] = {
            "type": model_type,
            "train_uplift_mean": float(train_uplift.mean()),
            "train_uplift_std": float(train_uplift.std()),
        }
        
        # Step 3: Prediction on Test Set
        console_log("3. PREDICTION", "Generating uplift scores for test set")
        
        X_test = test_df.select(FEATURE_COLS).to_numpy()
        y_test = test_df.select("target").to_numpy().ravel()
        treatment_test = test_df.select(TREATMENT_COL).to_numpy().ravel()
        
        test_uplift = model.predict_uplift(X_test)
        test_propensity = model.predict_propensity(X_test)
        
        print(f"Test Uplift: mean={test_uplift.mean():.4f}, std={test_uplift.std():.4f}")
        
        # Step 4: Customer Segmentation
        console_log("4. SEGMENTATION", "Classifying customers into segments")
        
        segmented_df = segment_customers(test_df, test_uplift, test_propensity)
        segment_stats = get_segment_statistics(segmented_df)
        
        for segment, stats in segment_stats.items():
            print(f"  {segment}: {stats['count']:,} ({stats['percentage']:.1f}%)")
        
        results["segmentation"] = segment_stats
        
        # Step 5: ROI Calculation
        console_log("5. ROI ANALYSIS", "Calculating expected ROI")
        
        roi_analysis = calculate_expected_roi(segmented_df)
        
        print(f"Incremental ROI: ${roi_analysis['incremental_roi']:,.2f}")
        print(f"Cost Savings: ${roi_analysis['cost_savings']:,.2f}")
        
        results["roi"] = roi_analysis
        
        mlflow.log_metric("incremental_roi", roi_analysis['incremental_roi'])
        mlflow.log_metric("cost_savings", roi_analysis['cost_savings'])
        
        # Step 6: Model Evaluation
        console_log("6. EVALUATION", "Computing Qini and decile metrics")
        
        eval_output = str(output_dir) if output_dir else None
        eval_results = evaluate_model(
            y_test, test_uplift, treatment_test, 
            model_name=model_type,
            output_dir=eval_output,
        )
        
        print(f"Qini Coefficient: {eval_results['qini_coefficient']:.4f}")
        
        results["evaluation"] = {
            "qini_coefficient": eval_results["qini_coefficient"],
        }
        
        mlflow.log_metric("qini_coefficient", eval_results['qini_coefficient'])
    
    # Step 7: Explainability (Top 5 Persuadables)
    console_log("7. EXPLAINABILITY", "Generating SHAP explanations")
    
    # Get top 5 Persuadables
    persuadables = segmented_df.filter(pl.col("segment") == "Persuadables")
    
    if len(persuadables) > 0:
        top_persuadables = persuadables.sort("uplift_score", descending=True).head(5)
        
        # Get indices in original test set
        # For simplicity, we'll explain a sample
        sample_indices = list(range(min(5, len(test_df))))
        
        explanation_dir = Path(output_dir) / "explanations" if output_dir else None
        
        reports = generate_explanation_report(
            segmented_df, X_test, model, sample_indices,
            output_dir=explanation_dir,
        )
        
        print(f"Generated {len(reports)} explanation reports")
        results["explanations"] = reports
    else:
        print("No Persuadables found to explain")
    
    # Summary
    console_log("PIPELINE COMPLETE", "Summary of Results")
    
    print(f"""
    Dataset: {len(train_df) + len(test_df):,} samples
    Model: {model_type}
    Qini Coefficient: {eval_results['qini_coefficient']:.4f}
    
    Segmentation:
    - Persuadables: {segment_stats.get('Persuadables', {}).get('count', 0):,}
    - Sure Things: {segment_stats.get('Sure Things', {}).get('count', 0):,}
    - Lost Causes: {segment_stats.get('Lost Causes', {}).get('count', 0):,}
    - Sleeping Dogs: {segment_stats.get('Sleeping Dogs', {}).get('count', 0):,}
    
    ROI Analysis:
    - Incremental ROI: ${roi_analysis['incremental_roi']:,.2f}
    - Cost Savings vs Random: ${roi_analysis['cost_savings']:,.2f}
    """)
    
    return results


def main():
    """CLI entry point."""
    parser = argparse.ArgumentParser(
        description="Customer Retention Command Center - Data Science Pipeline"
    )
    
    parser.add_argument(
        "--sample-size", type=int, default=SAMPLE_SIZE,
        help=f"Number of rows to sample (default: {SAMPLE_SIZE:,})"
    )
    parser.add_argument(
        "--model", type=str, default="T-Learner",
        choices=["T-Learner", "S-Learner"],
        help="Uplift model type"
    )
    parser.add_argument(
        "--skip-download", action="store_true",
        help="Skip download, load from processed data"
    )
    parser.add_argument(
        "--output-dir", type=str, default="outputs",
        help="Output directory for plots and reports"
    )
    
    args = parser.parse_args()
    
    print("\n" + "=" * 60)
    print("CUSTOMER RETENTION COMMAND CENTER")
    print("Causal Inference for Churn Prevention")
    print("=" * 60)
    
    results = run_pipeline(
        sample_size=args.sample_size,
        model_type=args.model,
        skip_download=args.skip_download,
        output_dir=args.output_dir,
    )
    
    print("\nPipeline finished successfully!")
    return results


if __name__ == "__main__":
    main()
