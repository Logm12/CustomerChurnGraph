"""
Customer Segmentation Module
============================
Implements the quadrant-based customer segmentation strategy:
- Persuadables: Respond positively to treatment
- Sure Things: Convert regardless of treatment
- Lost Causes: Won't convert regardless
- Sleeping Dogs: Negative treatment effect
"""
from enum import Enum
from typing import Dict, List, Tuple
import numpy as np
import polars as pl

from .config import (
    UPLIFT_THRESHOLD_HIGH,
    UPLIFT_THRESHOLD_LOW,
    PROPENSITY_THRESHOLD,
    SEGMENT_PERSUADABLES,
    SEGMENT_SURE_THINGS,
    SEGMENT_LOST_CAUSES,
    SEGMENT_SLEEPING_DOGS,
    get_logger,
)

logger = get_logger(__name__)


def console_log(func_name: str, message: str) -> None:
    """Helper function for console logging with function context."""
    print(f"[{func_name}] {message}")


class CustomerSegment(Enum):
    """Enumeration of customer segments."""
    PERSUADABLES = SEGMENT_PERSUADABLES
    SURE_THINGS = SEGMENT_SURE_THINGS
    LOST_CAUSES = SEGMENT_LOST_CAUSES
    SLEEPING_DOGS = SEGMENT_SLEEPING_DOGS


# Campaign strategy mapping
CAMPAIGN_STRATEGIES: Dict[str, Dict] = {
    SEGMENT_PERSUADABLES: {
        "action": "TARGET",
        "description": "Send personalized offer/coupon",
        "priority": 1,
        "expected_roi": "HIGH",
        "message": "Gửi coupon giảm 20% hoặc tặng data miễn phí"
    },
    SEGMENT_SURE_THINGS: {
        "action": "NONE",
        "description": "No action needed - will convert anyway",
        "priority": 4,
        "expected_roi": "NEUTRAL",
        "message": "Không cần làm gì - khách hàng trung thành"
    },
    SEGMENT_LOST_CAUSES: {
        "action": "NONE",
        "description": "No action - won't respond to treatment",
        "priority": 3,
        "expected_roi": "NEGATIVE",
        "message": "Không tốn tiền - xác suất churn cao bất kể hành động"
    },
    SEGMENT_SLEEPING_DOGS: {
        "action": "AVOID",
        "description": "DO NOT CONTACT - treatment causes churn",
        "priority": 2,
        "expected_roi": "VERY_NEGATIVE",
        "message": "TUYỆT ĐỐI KHÔNG liên hệ - sẽ gây khó chịu và rời đi"
    },
}


def classify_segment(
    uplift_score: float,
    propensity: float,
    uplift_threshold_high: float = UPLIFT_THRESHOLD_HIGH,
    uplift_threshold_low: float = UPLIFT_THRESHOLD_LOW,
    propensity_threshold: float = PROPENSITY_THRESHOLD,
) -> str:
    """
    Classify a customer into one of four segments based on uplift and propensity.
    
    Quadrant Logic:
    - Persuadables: High Uplift, Low Base Propensity
    - Sure Things: Low Uplift (positive), High Base Propensity
    - Lost Causes: Low Uplift, Low Base Propensity
    - Sleeping Dogs: Negative Uplift
    
    Args:
        uplift_score: CATE (Conditional Average Treatment Effect)
        propensity: Base conversion probability (without treatment)
        uplift_threshold_high: Threshold for high uplift
        uplift_threshold_low: Threshold for negative uplift
        propensity_threshold: Threshold for high propensity
        
    Returns:
        Segment name
    """
    # Sleeping Dogs: Negative treatment effect
    if uplift_score < uplift_threshold_low:
        return SEGMENT_SLEEPING_DOGS
    
    # Persuadables: High uplift, low base propensity
    if uplift_score >= uplift_threshold_high and propensity < propensity_threshold:
        return SEGMENT_PERSUADABLES
    
    # Sure Things: High base propensity (converts anyway)
    if propensity >= propensity_threshold:
        return SEGMENT_SURE_THINGS
    
    # Lost Causes: Low uplift, low propensity
    return SEGMENT_LOST_CAUSES


def segment_customers(
    df: pl.DataFrame,
    uplift_scores: np.ndarray,
    propensity_scores: np.ndarray,
) -> pl.DataFrame:
    """
    Assign segments to all customers in the DataFrame.
    
    Args:
        df: Customer DataFrame
        uplift_scores: Array of uplift scores
        propensity_scores: Array of propensity scores
        
    Returns:
        DataFrame with added 'segment' column
    """
    console_log("segment_customers", f"Segmenting {len(df)} customers")
    
    # Classify each customer
    segments = [
        classify_segment(u, p) 
        for u, p in zip(uplift_scores, propensity_scores)
    ]
    
    # Add to DataFrame
    df = df.with_columns([
        pl.Series("uplift_score", uplift_scores),
        pl.Series("propensity_score", propensity_scores),
        pl.Series("segment", segments),
    ])
    
    # Log segment distribution
    distribution = df.group_by("segment").agg(pl.len().alias("count"))
    console_log("segment_customers", f"Segment distribution:\n{distribution}")
    
    return df


def get_segment_statistics(df: pl.DataFrame) -> Dict[str, Dict]:
    """
    Calculate statistics for each segment.
    
    Args:
        df: DataFrame with segment assignments
        
    Returns:
        Dictionary with stats per segment
    """
    console_log("get_segment_statistics", "Calculating segment statistics")
    
    stats = {}
    
    for segment in [SEGMENT_PERSUADABLES, SEGMENT_SURE_THINGS, 
                   SEGMENT_LOST_CAUSES, SEGMENT_SLEEPING_DOGS]:
        segment_df = df.filter(pl.col("segment") == segment)
        
        count = len(segment_df)
        if count == 0:
            stats[segment] = {
                "count": 0,
                "percentage": 0.0,
                "avg_uplift": 0.0,
                "avg_propensity": 0.0,
            }
            continue
        
        stats[segment] = {
            "count": count,
            "percentage": round(count / len(df) * 100, 2),
            "avg_uplift": round(segment_df["uplift_score"].mean(), 4),
            "avg_propensity": round(segment_df["propensity_score"].mean(), 4),
            "strategy": CAMPAIGN_STRATEGIES[segment],
        }
    
    console_log("get_segment_statistics", f"Statistics computed for {len(stats)} segments")
    
    return stats


def get_campaign_strategy(segment: str) -> Dict:
    """
    Get the recommended campaign strategy for a segment.
    
    Args:
        segment: Segment name
        
    Returns:
        Strategy dictionary with action and description
    """
    strategy = CAMPAIGN_STRATEGIES.get(segment, {
        "action": "UNKNOWN",
        "description": "Unknown segment",
        "priority": 5,
    })
    
    console_log("get_campaign_strategy", f"Strategy for {segment}: {strategy['action']}")
    
    return strategy


def prioritize_customers(
    df: pl.DataFrame,
    budget_constraint: int = 1000,
) -> pl.DataFrame:
    """
    Prioritize customers for campaign targeting within budget.
    
    Strategy: Target Persuadables first, ordered by uplift score.
    
    Args:
        df: DataFrame with segment assignments
        budget_constraint: Maximum number of customers to target
        
    Returns:
        Top N customers to target
    """
    console_log("prioritize_customers", f"Prioritizing with budget={budget_constraint}")
    
    # Filter Persuadables only
    persuadables = df.filter(pl.col("segment") == SEGMENT_PERSUADABLES)
    
    # Sort by uplift (highest first)
    prioritized = persuadables.sort("uplift_score", descending=True)
    
    # Take top N based on budget
    targeted = prioritized.head(budget_constraint)
    
    console_log("prioritize_customers", f"Selected {len(targeted)} customers to target")
    
    return targeted


def calculate_expected_roi(
    df: pl.DataFrame,
    cost_per_contact: float = 1.0,
    value_per_conversion: float = 100.0,
) -> Dict[str, float]:
    """
    Calculate expected ROI from optimal targeting vs random targeting.
    
    Args:
        df: DataFrame with segment assignments
        cost_per_contact: Cost to contact one customer
        value_per_conversion: Revenue from one conversion
        
    Returns:
        Dictionary with incremental ROI metrics
    """
    console_log("calculate_expected_roi", "Calculating ROI")
    
    # Optimal targeting: Only Persuadables
    persuadables = df.filter(pl.col("segment") == SEGMENT_PERSUADABLES)
    n_persuadables = len(persuadables)
    avg_uplift_persuadables = persuadables["uplift_score"].mean() if n_persuadables > 0 else 0
    
    # Expected conversions with optimal targeting
    expected_conversions_optimal = n_persuadables * avg_uplift_persuadables
    cost_optimal = n_persuadables * cost_per_contact
    revenue_optimal = expected_conversions_optimal * value_per_conversion
    roi_optimal = revenue_optimal - cost_optimal
    
    # Random targeting (all customers)
    n_all = len(df)
    avg_uplift_all = df["uplift_score"].mean()
    
    expected_conversions_random = n_all * avg_uplift_all
    cost_random = n_all * cost_per_contact
    revenue_random = expected_conversions_random * value_per_conversion
    roi_random = revenue_random - cost_random
    
    # Incremental ROI
    incremental_roi = roi_optimal - roi_random
    
    result = {
        "optimal_targeting": {
            "n_customers": n_persuadables,
            "expected_conversions": round(expected_conversions_optimal, 2),
            "cost": round(cost_optimal, 2),
            "revenue": round(revenue_optimal, 2),
            "roi": round(roi_optimal, 2),
        },
        "random_targeting": {
            "n_customers": n_all,
            "expected_conversions": round(expected_conversions_random, 2),
            "cost": round(cost_random, 2),
            "revenue": round(revenue_random, 2),
            "roi": round(roi_random, 2),
        },
        "incremental_roi": round(incremental_roi, 2),
        "cost_savings": round(cost_random - cost_optimal, 2),
    }
    
    console_log("calculate_expected_roi", 
               f"Incremental ROI: ${result['incremental_roi']}, Cost Savings: ${result['cost_savings']}")
    
    return result


# =============================================================================
# MAIN EXECUTION (for testing)
# =============================================================================
if __name__ == "__main__":
    print("=" * 60)
    print("Segmentation Module Test")
    print("=" * 60)
    
    # Create mock data
    np.random.seed(42)
    n = 1000
    
    mock_df = pl.DataFrame({
        "customer_id": list(range(n)),
        "f0": np.random.randn(n),
    })
    
    # Mock scores
    uplift_scores = np.random.randn(n) * 0.05
    propensity_scores = np.random.rand(n)
    
    # Segment
    segmented_df = segment_customers(mock_df, uplift_scores, propensity_scores)
    print(segmented_df.head(10))
    
    # Stats
    stats = get_segment_statistics(segmented_df)
    for segment, stat in stats.items():
        print(f"\n{segment}: {stat}")
    
    # ROI
    roi = calculate_expected_roi(segmented_df)
    print(f"\nROI Analysis:")
    print(roi)
    
    print("\n" + "=" * 60)
    print("Segmentation test complete!")
    print("=" * 60)
