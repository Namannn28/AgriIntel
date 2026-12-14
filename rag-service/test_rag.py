import io
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["indexed_chunks"] >= 6


def test_rag_grounded_retrieval_pmkisan():
    res = client.post("/rag/query", json={"query": "How much money do farmers get in PM-KISAN?"})
    assert res.status_code == 200
    data = res.json()
    assert "6,000" in data["answer"]
    assert len(data["citations"]) >= 1
    assert "PM-KISAN" in data["citations"][0]["title"]


def test_rag_anti_hallucination_out_of_scope():
    res = client.post("/rag/query", json={"query": "What is the price of bitcoin on Mars?"})
    assert res.status_code == 200
    data = res.json()
    assert "No verified government scheme" in data["answer"]
    assert data["citations"] == []


def test_rag_ingest_and_retrieve_custom_txt():
    ingest = client.post(
        "/rag/ingest",
        data={"title": "Kisan Credit Card Policy", "doc_type": "subsidy_scheme"},
        files={"file": ("kcc.txt", io.BytesIO(b"Kisan Credit Card provides short-term crop loans at 4 percent interest with timely repayment."), "text/plain")}
    )
    assert ingest.status_code == 200
    assert ingest.json()["chunks_indexed"] >= 1

    query = client.post("/rag/query", json={"query": "interest rate for Kisan Credit Card crop loans"})
    assert query.status_code == 200
    assert "4 percent" in query.json()["answer"]
