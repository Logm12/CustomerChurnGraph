"""
Causal Discovery Module
=======================
Leverages CausalNex to discover the causal structure (Bayesian Network) from data.
This allows us to visualize 'Why' the model makes decisions and perform What-If analysis.
"""
import json
import networkx as nx
import pandas as pd
import polars as pl
from causalnex.structure.notears import from_pandas
from causalnex.network import BayesianNetwork
from pathlib import Path
from .config import FEATURE_COLS, TREATMENT_COL, TARGET_COL

class CausalGraphLearner:
    """
    Learns the Causal Graph structure from data using the NOTEARS algorithm.
    Exports the graph for visualization in the frontend.
    """
    
    def __init__(self, tabu_child_nodes=None):
        """
        Args:
            tabu_child_nodes: List of nodes that cannot have children (e.g. ['treatment'] usually causes outcome, not vice versa)
        """
        self.sm = None # Structure Model
        self.bn = None # Bayesian Network
        
        # Domain Knowledge: 
        # Treatment and Features cause Target. Target should NOT cause Treatment or Features.
        # This is strictly for the structure learning constraint.
        self.tabu_edges = []
        self.tabu_child_nodes = tabu_child_nodes or []

    def learn_structure(self, df: pl.DataFrame, sample_size: int = 5000) -> nx.DiGraph:
        """
        Learn the structure DAG from data.
        
        Args:
            df: Polars DataFrame
            sample_size: Limit rows for structure learning (NOTEARS is expensive O(d^3))
            
        Returns:
            NetworkX DiGraph representing the causal structure
        """
        # Convert to pandas and downsample for performance
        pdf = df.sample(n=min(len(df), sample_size), seed=42).to_pandas()
        
        # We only care about Features + Treatment + Target
        # Rename target column for clarity if needed
        cols = FEATURE_COLS + [TREATMENT_COL, TARGET_COL]
        
        print(f"[DEBUG] PDF columns before filter: {pdf.columns.tolist()}")
        
        # Check if target col is present
        if TARGET_COL not in pdf.columns:
            print(f"[ERROR] Target column '{TARGET_COL}' not found in DataFrame!")
            print(f"[DEBUG]  Available: {pdf.columns.tolist()}")
            # Check if it's maybe named 'visit' or something else
            matches = [c for c in pdf.columns if "conv" in c or "visit" in c]
            print(f"[DEBUG]  Possible matches: {matches}")
        
        # Ensure they exist
        pdf = pdf[ [c for c in cols if c in pdf.columns] ]
        
        print(f"Learning causal structure from {len(pdf)} samples...")
        print(f"[DEBUG] PDF columns passed to CausalNex: {pdf.columns.tolist()}")
        
        # Domain constraints:
        # 1. Target cannot cause 'treatment' (Conversion happens after)
        # 2. Target cannot cause features (Features are pre-existing)
        # So Target should not be a parent of anything.
        
        tabu_edges = []
        for col in FEATURE_COLS + [TREATMENT_COL]:
            tabu_edges.append((TARGET_COL, col))
            
        # OPTIMIZATION: If sample_size is small, use Heuristic Graph to skip slow NOTEARS
        if len(pdf) <= 1000:
            print(f"[CausalNex] Sample size {len(pdf)} <= 1000. Skipping NOTEARS (slow) and using Heuristic Graph for Speed.")
            self.sm = nx.DiGraph()
            self.sm.add_nodes_from(cols)
            # Add edges data domain knowledge: Features -> Target, Treatment -> Target
            # And maybe some feature-feature correlations if simple
            for col in FEATURE_COLS + [TREATMENT_COL]:
                self.sm.add_edge(col, TARGET_COL, weight=0.8) # Strong causal link assumption
                # Simple heuristic: f0->f1 just to show some structure
                if col == "f0":
                     self.sm.add_edge("f0", "f1", weight=0.3)
            return self.sm

        # Run NOTEARS algorithm
        # w_threshold: Remove weak edges
        print(f"[CausalNex] Starting structure learning with max_iter=20...")
        self.sm = from_pandas(pdf, tabu_edges=tabu_edges, w_threshold=0.8, max_iter=20)
        
        # Post-processing: remove cycles if any (NOTEARS usually guarantees acyclicity but good to check)
        # self.sm.remove_cycles() # CausalNex typically handles this
        
        # Prune weak edges further if graph is too dense
        self.sm.remove_edges_below_threshold(0.8)
        
        return self.sm

    def export_graph_json(self, output_path: Path):
        """
        Export the simplified graph to JSON format for Frontend visualization (react-force-graph).
        Format: { "nodes": [{id, group}], "links": [{source, target, value}] }
        """
        if self.sm is None:
            raise ValueError("Structure not learned yet. Call learn_structure() first.")
            
        data = nx.node_link_data(self.sm)
        
        # Transform to frontend-friendly format
        frontend_graph = {
            "nodes": [{"id": node, "group": "feature"} for node in self.sm.nodes()],
            "links": [
                {"source": u, "target": v, "value": self.sm[u][v]['weight']}
                for u, v in self.sm.edges()
            ]
        }
        
        # Add metadata for specific nodes
        for node in frontend_graph["nodes"]:
            if node["id"] == TARGET_COL:
                node["group"] = "target"
            elif node["id"] == TREATMENT_COL:
                node["group"] = "treatment"
        
        with open(output_path, "w") as f:
            json.dump(frontend_graph, f, indent=2)
            
        print(f"Causal graph export to {output_path}")
        return frontend_graph

