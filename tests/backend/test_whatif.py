import requests
import json

url = "http://localhost:8100/api/v1/insights/what-if"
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

try:
    print(f"Testing POST {url}")
    r = requests.post(url, json=payload)
    print(f"Status: {r.status_code}")
    print(r.text)
except Exception as e:
    print(e)
