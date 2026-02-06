"""
Causal Insights API
===================
Endpoints for improving interpretability:
1. Get Causal Graph (Visualization)
2. What-If Analysis (Counterfactuals)
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from app.schemas import CausalGraphResponse, WhatIfRequest, WhatIfResponse
from app.core.model_loader import ModelManager

router = APIRouter(tags=["insights"])

@router.get("/causal-graph", response_model=CausalGraphResponse)
async def get_causal_graph():
    """
    Get the learned Causal Structure (nodes and links) to visualize in Frontend.
    """
    graph_data = ModelManager.get_causal_graph()
    if not graph_data:
        raise HTTPException(status_code=404, detail="Causal Graph not found. Please run training pipeline first.")
    
    return graph_data

@router.post("/what-if", response_model=WhatIfResponse)
async def perform_what_if_analysis(request: WhatIfRequest):
    """
    Real-time What-If Analysis.
    Predicts how Uplift Score changes if we modify specific features (e.g., increase discount).
    Uses the loaded Uplift Model for inference.
    """
    model = ModelManager.get_model()
    if not model:
        raise HTTPException(status_code=503, detail="Model not loaded")
        
    # Base Prediction (Original)
    # We need to construct input array for the model
    # Assuming logic to convert request to features is available or we use raw features
    
    # NOTE: In a real scenario, we would use the CausalNex Bayesian Network for true counterfactuals.
    # For this "Lightweight" version, we simulate What-If by perturbing inputs to the T-Learner.
    
    try:
        # Convert base features to array
        base_features = request.base_customer.to_feature_array()
        
        # Calculate Base Uplift
        base_uplift = model.predict_uplift([base_features])[0]
        
        # Apply changes
        modified_customer = request.base_customer.model_copy()
        
        # Apply modifications (e.g. "f0": 1.5)
        for feature, value in request.modifications.items():
            if hasattr(modified_customer, feature):
                setattr(modified_customer, feature, value)
                
        modified_features = modified_customer.to_feature_array()
        
        # Calculate New Uplift
        new_uplift = model.predict_uplift([modified_features])[0]
        
        return {
            "original_uplift": float(base_uplift),
            "new_uplift": float(new_uplift),
            "delta": float(new_uplift - base_uplift),
            "applied_modifications": request.modifications
        }
        
    except Exception as e:
        import traceback
        print(f"[ERROR] What-If Analysis failed: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"What-If Analysis failed: {str(e)}")
