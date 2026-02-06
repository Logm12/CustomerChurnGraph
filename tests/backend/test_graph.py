import requests
try:
    print("Testing GET http://localhost:8100/api/v1/insights/causal-graph")
    r = requests.get("http://localhost:8100/api/v1/insights/causal-graph", timeout=5)
    print(f"Status: {r.status_code}")
    if r.status_code == 200:
        print("Success! Graph loaded.")
    else:
        print(f"Failed. content: {r.text[:200]}")
except Exception as e:
    print(f"Error: {e}")
