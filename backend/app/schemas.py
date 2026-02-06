"""
Pydantic schemas for API request/response validation.
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum


class SegmentType(str, Enum):
    """Customer segment types."""
    PERSUADABLES = "Persuadables"
    SURE_THINGS = "Sure Things"
    LOST_CAUSES = "Lost Causes"
    SLEEPING_DOGS = "Sleeping Dogs"


class ActionType(str, Enum):
    """Recommended actions."""
    TARGET = "TARGET"
    NONE = "NONE"
    AVOID = "AVOID"


# ============================================
# Request Schemas
# ============================================

class CustomerFeatures(BaseModel):
    """Single customer features for prediction."""
    customer_id: str = Field(..., description="Unique customer identifier")
    f0: float = Field(..., description="Feature 0")
    f1: float = Field(..., description="Feature 1")
    f2: float = Field(..., description="Feature 2")
    f3: float = Field(..., description="Feature 3")
    f4: float = Field(..., description="Feature 4")
    f5: float = Field(..., description="Feature 5")
    f6: float = Field(..., description="Feature 6")
    f7: float = Field(..., description="Feature 7")
    f8: float = Field(..., description="Feature 8")
    f9: float = Field(..., description="Feature 9")
    f10: float = Field(..., description="Feature 10")
    f11: float = Field(..., description="Feature 11")
    
    def to_feature_array(self) -> List[float]:
        """Convert to feature array for model input."""
        return [self.f0, self.f1, self.f2, self.f3, self.f4, self.f5,
                self.f6, self.f7, self.f8, self.f9, self.f10, self.f11]


class BatchAnalyzeRequest(BaseModel):
    """Request for batch customer analysis."""
    customers: List[CustomerFeatures] = Field(..., min_length=1, max_length=10000)
    
    class Config:
        json_schema_extra = {
            "example": {
                "customers": [
                    {"customer_id": "C001", "f0": 0.5, "f1": -0.3, "f2": 1.2, "f3": 0.0,
                     "f4": -0.5, "f5": 0.8, "f6": 2, "f7": 5, "f8": 3, "f9": 1, "f10": 7, "f11": 4}
                ]
            }
        }


class SimulationRequest(BaseModel):
    """Request for budget simulation."""
    budget: int = Field(..., ge=0, description="Marketing budget (number of customers to target)")
    cost_per_contact: float = Field(default=1.0, ge=0)
    value_per_conversion: float = Field(default=100.0, ge=0)


# ============================================
# Response Schemas
# ============================================

class CustomerAnalysisResult(BaseModel):
    """Analysis result for a single customer."""
    customer_id: str
    uplift_score: float
    propensity_score: float
    segment: SegmentType
    recommended_action: ActionType
    action_description: str
    priority: int


class BatchAnalyzeResponse(BaseModel):
    """Response for batch analysis."""
    total_customers: int
    results: List[CustomerAnalysisResult]
    segment_distribution: Dict[str, int]
    processing_time_ms: float


class StrategyResponse(BaseModel):
    """Response for individual customer strategy."""
    customer_id: str
    segment: SegmentType
    uplift_score: float
    propensity_score: float
    recommended_action: ActionType
    action_description: str
    action_message: str
    priority: int
    top_factors: Optional[List[Dict[str, Any]]] = None


class SegmentStats(BaseModel):
    """Statistics for a segment."""
    count: int
    percentage: float
    avg_uplift: float
    avg_propensity: float
    action: ActionType


class DashboardStats(BaseModel):
    """Dashboard overview statistics."""
    total_customers: int
    segments: Dict[str, SegmentStats]
    model_info: Dict[str, Any]
    roi_analysis: Dict[str, Any]


class SimulationResponse(BaseModel):
    """Response for budget simulation."""
    budget: int
    customers_targeted: int
    expected_conversions: float
    expected_revenue: float
    expected_cost: float
    expected_roi: float
    comparison_vs_random: Dict[str, float]


# ============================================
# Causal Insights Schemas
# ============================================

class GraphNode(BaseModel):
    id: str
    group: str

class GraphLink(BaseModel):
    source: str
    target: str
    value: float

class CausalGraphResponse(BaseModel):
    nodes: List[GraphNode]
    links: List[GraphLink]

class WhatIfRequest(BaseModel):
    base_customer: CustomerFeatures
    modifications: Dict[str, float] = Field(..., description="Features to change, e.g., {'f0': 1.2}")

class WhatIfResponse(BaseModel):
    original_uplift: float
    new_uplift: float
    delta: float
    applied_modifications: Dict[str, float]
