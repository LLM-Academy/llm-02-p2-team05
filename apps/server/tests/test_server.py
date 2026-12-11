import pytest
from fastapi.testclient import TestClient

from src import config
from src.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


@pytest.mark.parametrize("origin, allowed", [("https://4sight-eyewear.vercel.app", True), ("https://evil.example", False)])
def test_only_our_web_can_call(origin, allowed):
    r = client.get("/health", headers={"Origin": origin})
    assert (r.headers.get("access-control-allow-origin") == origin) is allowed


def test_missing_keys_shows_names_only(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-value")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    assert config.missing_keys() == ["GEMINI_API_KEY"]


def test_env_file_is_at_repo_root():
    assert (config.REPO_ROOT / "CLAUDE.md").exists()
