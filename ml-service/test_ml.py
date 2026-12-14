import io
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_price_forecast_varies_by_crop():
    wheat = client.post("/predict/price", json={
        "crop_name": "Wheat",
        "state": "Madhya Pradesh",
        "district": "Sehore",
        "forecast_days": 15
    })
    gram = client.post("/predict/price", json={
        "crop_name": "Gram",
        "state": "Madhya Pradesh",
        "district": "Sehore",
        "forecast_days": 15
    })
    assert wheat.status_code == 200
    assert gram.status_code == 200
    assert wheat.json()["msp_price"] == 2275.0
    assert gram.json()["msp_price"] == 5440.0
    assert len(wheat.json()["forecast_series"]) >= 3


def test_crop_recommendation_distinguishes_climates():
    # High rainfall + high humidity -> Rice
    rice_res = client.post("/recommend/crop", json={
        "nitrogen": 90, "phosphorus": 48, "potassium": 45,
        "temperature": 27, "humidity": 85, "ph": 6.4, "rainfall": 220
    })
    # Cool + low rainfall + high P/K -> Chickpea or Wheat
    dry_res = client.post("/recommend/crop", json={
        "nitrogen": 35, "phosphorus": 65, "potassium": 75,
        "temperature": 20, "humidity": 40, "ph": 7.0, "rainfall": 60
    })
    assert rice_res.status_code == 200
    assert dry_res.status_code == 200
    assert rice_res.json()["recommended_crop"] == "Rice"
    assert dry_res.json()["recommended_crop"] != "Rice"


def test_disease_rejects_non_image():
    res = client.post(
        "/predict/disease",
        files={"file": ("notes.txt", io.BytesIO(b"not an image"), "text/plain")}
    )
    assert res.status_code == 400
