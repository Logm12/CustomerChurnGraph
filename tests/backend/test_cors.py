import requests
try:
    print("Testing GET http://localhost:8100/api/v1/dashboard/stats")
    r = requests.get("http://localhost:8100/api/v1/dashboard/stats", timeout=5)
    print(f"Status: {r.status_code}")
    print(f"Headers: {r.headers}")
except Exception as e:
    print(f"Error: {e}")

try:
    print("\nTesting OPTIONS http://localhost:8100/api/v1/dashboard/stats")
    r = requests.options("http://localhost:8100/api/v1/dashboard/stats", headers={"Origin": "http://localhost:3100", "Access-Control-Request-Method": "GET"}, timeout=5)
    print(f"Status: {r.status_code}")
    print(f"Headers: {r.headers}")
except Exception as e:
    print(f"Error: {e}")
