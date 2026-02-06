"""
ML Model Loader - Loads trained uplift models from data_science module.
"""
import pickle
import json
from pathlib import Path
from typing import Optional, Any, Dict
import numpy as np

from app.core.config import settings


class ModelManager:
    """Singleton manager for ML models."""
    
    _t_learner: Optional[Any] = None
    _causal_graph: Optional[Dict] = None
    _is_loaded: bool = False
    
    @classmethod
    def load_models(cls) -> None:
        """Load trained models from disk."""
        models_dir = settings.MODELS_DIR
        
        control_path = models_dir / "t_learner_control.pkl"
        treatment_path = models_dir / "t_learner_treatment.pkl"
        
        if not control_path.exists() or not treatment_path.exists():
            print(f"[ModelManager] Warning: Pickle models not found at {models_dir}")
            print("[ModelManager] 'What-If' analysis will be unavailable.")
        else:
            print(f"[ModelManager] Loading models from {models_dir}")
            try:
                # Load both models
                with open(control_path, "rb") as f:
                    control_model = pickle.load(f)
                
                with open(treatment_path, "rb") as f:
                    treatment_model = pickle.load(f)
                
                # Create a simple wrapper
                cls._t_learner = {
                    "control": control_model,
                    "treatment": treatment_model,
                }
            except Exception as e:
                print(f"[ModelManager] Error loading pickle models: {e}")
        
        # Load Causal Graph (Optional)
        # Try both models_dir and standard output location
        graph_path = models_dir / "causal_graph.json"
        
        # Fallback to /app/outputs (mounted volume)
        if not graph_path.exists():
            graph_path = Path("/app/outputs/causal_graph.json")
            
        if graph_path.exists():
            try:
                with open(graph_path, "r") as f:
                    cls._causal_graph = json.load(f)
                print(f"[ModelManager] Causal Graph loaded from {graph_path}")
            except Exception as e:
                print(f"[ModelManager] Failed to load Causal Graph: {e}")
        else:
            print(f"[ModelManager] Causal Graph not found at {graph_path}")

        # Set loaded status if at least one component is available
        cls._is_loaded = (cls._t_learner is not None) or (cls._causal_graph is not None)
        print(f"[ModelManager] Loading complete. Success: {cls._is_loaded}")
    
    @classmethod
    def is_loaded(cls) -> bool:
        """Check if models are loaded."""
        return cls._is_loaded

    @classmethod
    def get_causal_graph(cls) -> Optional[Dict]:
        """Get the loaded causal graph."""
        return cls._causal_graph

    @classmethod
    def get_model(cls):
        """Get the loading model instance wrapper."""
        if not cls._is_loaded:
             return None
        return cls
    
    @classmethod
    def predict_uplift(cls, X: np.ndarray) -> np.ndarray:
        """
        Predict uplift scores for given features.
        
        Args:
            X: Feature matrix (n_samples, 12)
            
        Returns:
            Uplift scores
        """
        if not cls._is_loaded:
            raise RuntimeError("Models not loaded. Call load_models() first.")
        
        # Predict with both models
        p_control = cls._t_learner["control"].predict_proba(X)[:, 1]
        p_treatment = cls._t_learner["treatment"].predict_proba(X)[:, 1]
        
        uplift = p_treatment - p_control
        return uplift
    
    @classmethod
    def predict_propensity(cls, X: np.ndarray) -> np.ndarray:
        """Predict baseline propensity (control probability)."""
        if not cls._is_loaded:
            raise RuntimeError("Models not loaded.")
        
        return cls._t_learner["control"].predict_proba(X)[:, 1]
    
    @classmethod
    def get_model_info(cls) -> dict:
        """Get model information."""
        return {
            "is_loaded": cls._is_loaded,
            "model_type": "T-Learner",
            "models_dir": str(settings.MODELS_DIR),
        }
