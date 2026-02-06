"""
API Router - All endpoints for Customer Retention API.
"""
import time
from typing import List, Optional
import numpy as np
from fastapi import APIRouter, HTTPException, Query

from app.core.model_loader import ModelManager
from app.schemas import (
    CustomerFeatures,
    BatchAnalyzeRequest,
    BatchAnalyzeResponse,
    CustomerAnalysisResult,
    StrategyResponse,
    DashboardStats,
    SimulationResponse,
    SimulationRequest,
    SegmentType,
    SegmentType,
    ActionType,
    SegmentStats,
)
from app.api import insights

router = APIRouter()

# Include sub-routers
router.include_router(insights.router, prefix="/insights")

# Segment thresholds
UPLIFT_THRESHOLD_HIGH = 0.01
UPLIFT_THRESHOLD_LOW = -0.01
PROPENSITY_THRESHOLD = 0.5

# Strategy mapping
STRATEGIES = {
    SegmentType.PERSUADABLES: {
        "action": ActionType.TARGET,
        "description": "Send personalized offer/coupon",
        "message": "Gửi coupon giảm 20% hoặc tặng data miễn phí",
        "priority": 1,
    },
    SegmentType.SURE_THINGS: {
        "action": ActionType.NONE,
        "description": "No action needed - will convert anyway",
        "message": "Không cần làm gì - khách hàng trung thành",
        "priority": 4,
    },
    SegmentType.LOST_CAUSES: {
        "action": ActionType.NONE,
        "description": "No action - won't respond to treatment",
        "message": "Không tốn tiền - xác suất churn cao",
        "priority": 3,
    },
    SegmentType.SLEEPING_DOGS: {
        "action": ActionType.AVOID,
        "description": "DO NOT CONTACT - treatment causes churn",
        "message": "TUYỆT ĐỐI KHÔNG liên hệ - sẽ gây khó chịu",
        "priority": 2,
    },
}


def classify_segment(uplift: float, propensity: float) -> SegmentType:
    """Classify customer into segment based on uplift and propensity."""
    if uplift < UPLIFT_THRESHOLD_LOW:
        return SegmentType.SLEEPING_DOGS
    if uplift >= UPLIFT_THRESHOLD_HIGH and propensity < PROPENSITY_THRESHOLD:
        return SegmentType.PERSUADABLES
    if propensity >= PROPENSITY_THRESHOLD:
        return SegmentType.SURE_THINGS
    return SegmentType.LOST_CAUSES


# ============================================
# Endpoints
# ============================================

@router.post("/analyze", response_model=BatchAnalyzeResponse)
async def analyze_customers(request: BatchAnalyzeRequest):
    """
    Analyze a batch of customers and return uplift predictions with segmentation.
    
    This endpoint processes customer features, predicts uplift scores,
    and classifies each customer into strategic segments.
    """
    print(f"[API /analyze] Processing {len(request.customers)} customers")
    start_time = time.time()
    
    if not ModelManager.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="ML models not loaded. Please ensure models are trained first."
        )
    
    # Convert to numpy array
    features = np.array([c.to_feature_array() for c in request.customers])
    customer_ids = [c.customer_id for c in request.customers]
    
    # Predict
    uplift_scores = ModelManager.predict_uplift(features)
    propensity_scores = ModelManager.predict_propensity(features)
    
    # Classify and build results
    results = []
    segment_counts = {s: 0 for s in SegmentType}
    
    for i, (cid, uplift, prop) in enumerate(zip(customer_ids, uplift_scores, propensity_scores)):
        segment = classify_segment(uplift, prop)
        strategy = STRATEGIES[segment]
        segment_counts[segment] += 1
        
        results.append(CustomerAnalysisResult(
            customer_id=cid,
            uplift_score=round(float(uplift), 4),
            propensity_score=round(float(prop), 4),
            segment=segment,
            recommended_action=strategy["action"],
            action_description=strategy["description"],
            priority=strategy["priority"],
        ))
    
    processing_time = (time.time() - start_time) * 1000
    print(f"[API /analyze] Completed in {processing_time:.2f}ms")
    
    return BatchAnalyzeResponse(
        total_customers=len(results),
        results=results,
        segment_distribution={s.value: c for s, c in segment_counts.items()},
        processing_time_ms=round(processing_time, 2),
    )


@router.get("/customer/{customer_id}/strategy", response_model=StrategyResponse)
async def get_customer_strategy(
    customer_id: str,
    f0: float = Query(...), f1: float = Query(...), f2: float = Query(...),
    f3: float = Query(...), f4: float = Query(...), f5: float = Query(...),
    f6: float = Query(...), f7: float = Query(...), f8: float = Query(...),
    f9: float = Query(...), f10: float = Query(...), f11: float = Query(...)
):
    """
    Get retention strategy for a single customer.
    
    Returns the recommended action, segment classification, and explanation.
    """
    print(f"[API /customer/{customer_id}/strategy] Getting strategy")
    
    if not ModelManager.is_loaded():
        raise HTTPException(status_code=503, detail="ML models not loaded.")
    
    features = np.array([[f0, f1, f2, f3, f4, f5, f6, f7, f8, f9, f10, f11]])
    
    uplift = ModelManager.predict_uplift(features)[0]
    propensity = ModelManager.predict_propensity(features)[0]
    segment = classify_segment(uplift, propensity)
    strategy = STRATEGIES[segment]
    
    return StrategyResponse(
        customer_id=customer_id,
        segment=segment,
        uplift_score=round(float(uplift), 4),
        propensity_score=round(float(propensity), 4),
        recommended_action=strategy["action"],
        action_description=strategy["description"],
        action_message=strategy["message"],
        priority=strategy["priority"],
    )


@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    """
    Get overall dashboard statistics.
    
    Returns segment distribution, model info, and ROI analysis.
    """
    print("[API /dashboard/stats] Getting dashboard stats")
    
    # In a real app, this would query the database
    # For now, return mock/cached data
    
    model_info = ModelManager.get_model_info()
    
    # Mock segment data (in production, query from DB)
    segments = {
        "Persuadables": SegmentStats(
            count=421, percentage=2.1, avg_uplift=0.025, avg_propensity=0.15, action=ActionType.TARGET
        ),
        "Sure Things": SegmentStats(
            count=0, percentage=0.0, avg_uplift=0.005, avg_propensity=0.65, action=ActionType.NONE
        ),
        "Lost Causes": SegmentStats(
            count=19551, percentage=97.8, avg_uplift=0.001, avg_propensity=0.08, action=ActionType.NONE
        ),
        "Sleeping Dogs": SegmentStats(
            count=28, percentage=0.1, avg_uplift=-0.02, avg_propensity=0.12, action=ActionType.AVOID
        ),
    }
    
    roi_analysis = {
        "incremental_roi": 19122.80,
        "cost_savings": 19579.00,
        "optimal_budget": 421,
    }
    
    return DashboardStats(
        total_customers=20000,
        segments=segments,
        model_info=model_info,
        roi_analysis=roi_analysis,
    )


@router.post("/simulate", response_model=SimulationResponse)
async def simulate_campaign(request: SimulationRequest):
    """
    Simulate campaign ROI for a given budget.
    
    Calculates expected outcomes if targeting top N Persuadables.
    """
    print(f"[API /simulate] Budget: {request.budget}")
    
    # Mock calculation (in production, use actual data)
    avg_uplift = 0.025  # Average uplift for Persuadables
    
    customers_targeted = min(request.budget, 421)  # Cap at available Persuadables
    expected_conversions = customers_targeted * avg_uplift
    expected_revenue = expected_conversions * request.value_per_conversion
    expected_cost = customers_targeted * request.cost_per_contact
    expected_roi = expected_revenue - expected_cost
    
    # Comparison with random targeting
    random_conversions = customers_targeted * 0.002  # Much lower for random
    random_revenue = random_conversions * request.value_per_conversion
    random_roi = random_revenue - expected_cost
    
    return SimulationResponse(
        budget=request.budget,
        customers_targeted=customers_targeted,
        expected_conversions=round(expected_conversions, 2),
        expected_revenue=round(expected_revenue, 2),
        expected_cost=round(expected_cost, 2),
        expected_roi=round(expected_roi, 2),
        comparison_vs_random={
            "random_roi": round(random_roi, 2),
            "improvement": round(expected_roi - random_roi, 2),
            "improvement_percent": round((expected_roi / random_roi - 1) * 100, 1) if random_roi > 0 else 0,
        },
    )


@router.get("/health")
async def api_health():
    """API health check."""
    return {
        "status": "healthy",
        "models_loaded": ModelManager.is_loaded(),
    }
