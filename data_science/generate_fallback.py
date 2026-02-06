
import json
import pickle
import networkx as nx
from pathlib import Path
import numpy as np
from sklearn.dummy import DummyClassifier

# Paths (Relative to WORKDIR. In backend container, WORKDIR=/app, so 'outputs' -> '/app/outputs')
OUTPUT_DIR = Path("outputs")
MODELS_DIR = Path("models")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

# 1. Generate Heuristic Causal Graph
print("Generating Heuristic Causal Graph...")

G = nx.DiGraph()

# Add Nodes with 'group' attribute (REQUIRED by Frontend/Pydantic)
# Target
G.add_node("conversion", group="target")
# Treatment
G.add_node("treatment", group="treatment")
# Features
features = [f"f{i}" for i in range(12)]
for f in features:
    G.add_node(f, group="feature")

# Add intuitive edges (Domain Knowledge)
# Add intuitive edges (Domain Knowledge)
# Price sensitivity (f0) -> Conversion
G.add_edge("f0", "conversion", value=0.8)
# Discount (treatment) -> Conversion (High impact)
G.add_edge("treatment", "conversion", value=0.9)
# Usage frequency (f2) -> Conversion
G.add_edge("f2", "conversion", value=0.6)
# Customer tenure (f3) -> Usage frequency (f2)
G.add_edge("f3", "f2", value=0.4)
# Satisfaction (f4) -> Churn/Conversion
G.add_edge("f4", "conversion", value=0.7)

graph_data = nx.node_link_data(G)
with open(OUTPUT_DIR / "causal_graph.json", "w") as f:
    json.dump(graph_data, f)
print(f"Saved {OUTPUT_DIR / 'causal_graph.json'}")

# 2. Generate Dummy T-Learner Models (for What-If to work without crash)
print("Generating Dummy Scikit-Learn Models...")

# Create fitted dummy models
control_model = DummyClassifier(strategy="uniform", random_state=42)
treatment_model = DummyClassifier(strategy="uniform", random_state=42)

# Fit on dummy data to initialize
X_dummy = np.random.rand(10, 12)
y_dummy = np.random.randint(0, 2, 10)
control_model.fit(X_dummy, y_dummy)
treatment_model.fit(X_dummy, y_dummy)

with open(MODELS_DIR / "t_learner_control.pkl", "wb") as f:
    pickle.dump(control_model, f)
with open(MODELS_DIR / "t_learner_treatment.pkl", "wb") as f:
    pickle.dump(treatment_model, f)

print("Saved dummy models to models/")
