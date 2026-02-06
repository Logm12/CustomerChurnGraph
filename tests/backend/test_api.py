import pytest
import requests
import json

BASE_URL = "http://localhost:8100/api/v1"

@pytest.fixture
def api_client():
    return requests.Session()

def test_health_check(api_client):
    """Verify backend is healthy."""
    response = api_client.get(f"{BASE_URL}/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_get_causal_graph(api_client):
    """Verify Causal Graph loads and has correct structure."""
    response = api_client.get(f"{BASE_URL}/insights/causal-graph")
    assert response.status_code == 200
    data = response.json()
    assert "nodes" in data
    assert "links" in data
    assert len(data["nodes"]) > 0

def test_what_if_simulation(api_client):
    """Verify What-If simulation returns valid uplift scores."""
    payload = {
        "base_customer": {
            "customer_id": "BS_TEST_001",
            "f0": 0.5, "f1": -0.2, "f2": 1.0, "f3": 0.0, "f4": -0.5, "f5": 0.8,
            "f6": 2, "f7": 5, "f8": 3, "f9": 1, "f10": 7, "f11": 4
        },
        "modifications": {
            "f0": 1.5
        }
    }
    response = api_client.post(f"{BASE_URL}/insights/what-if", json=payload)
    if response.status_code != 200:
        pytest.fail(f"Simulation failed: {response.text}")
    
    assert response.status_code == 200
    data = response.json()
    assert "original_uplift" in data
    assert "new_uplift" in data
    assert "delta" in data
    assert data["applied_modifications"] == {"f0": 1.5}
