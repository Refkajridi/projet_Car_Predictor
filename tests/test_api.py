import json
import urllib.error
import urllib.request


API_URL = "http://127.0.0.1:8000"


def get_json(path):
    with urllib.request.urlopen(f"{API_URL}{path}", timeout=5) as response:
        return json.loads(response.read().decode("utf-8"))


def post_json(path, payload):
    data = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        f"{API_URL}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.loads(response.read().decode("utf-8"))


def main():
    try:
        health = get_json("/health")
        assert health["status"] == "ok", "Endpoint /health invalide"

        models = get_json("/models")
        assert isinstance(models.get("models"), list), "Endpoint /models invalide"

        payload = {
            "model_name": models["models"][0] if models["models"] else "Random Forest",
            "features": {
                "manufacturer": "TOYOTA",
                "year": 2015,
                "category": "Sedan",
                "color": "Silver",
                "fuel": "Petrol",
                "engineVol": 2.0,
                "gear": "Automatic",
                "cylinders": 4,
                "mileage": 100000,
                "drive": "Front",
                "doors": "4",
                "airbags": 4,
                "leather": "No",
                "wheel": "Left wheel",
                "levy": 0,
            },
        }
        prediction = post_json("/predict", payload)
        assert prediction["status"] == "success", "Prediction echouee"
        assert prediction["price"] > 0, "Prix predit invalide"

        print("Tests API OK")
    except urllib.error.URLError as exc:
        raise SystemExit(
            "API indisponible. Lancez le backend avant le test: "
            "cd backend && uvicorn app:app --port 8000"
        ) from exc


if __name__ == "__main__":
    main()
