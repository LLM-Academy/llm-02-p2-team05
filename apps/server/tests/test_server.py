import os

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


@pytest.fixture
def no_gemini(monkeypatch):
    for name in [n for n in os.environ if n.startswith("GEMINI_API_KEY")]:
        monkeypatch.delenv(name)


@pytest.fixture(autouse=True)
def default_llm(monkeypatch):
    """내 PC의 .env 값이 테스트 결과를 바꾸지 않게 합니다."""
    for name in [n for n in os.environ if "_MODEL_" in n]:
        monkeypatch.delenv(name)
    monkeypatch.delenv("LLM_PROVIDERS", raising=False)


def test_missing_keys_shows_names_only(no_gemini, monkeypatch):
    assert config.missing_keys() == ["GEMINI_API_KEY"]
    monkeypatch.setenv("GEMINI_API_KEY_2", "test-value")
    assert config.missing_keys() == []


def test_claude_key_is_needed_only_when_claude_is_on(no_gemini, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-value")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")
    assert config.missing_keys() == []
    monkeypatch.setenv("LLM_PROVIDERS", "gemini,claude")
    assert config.missing_keys() == ["ANTHROPIC_API_KEY"]


def test_reads_several_gemini_keys_in_order(no_gemini, monkeypatch):
    for name, value in {"GEMINI_API_KEY_10": "c", "GEMINI_API_KEY_2": "b", "GEMINI_API_KEY": "a", "GEMINI_API_KEY_3": ""}.items():
        monkeypatch.setenv(name, value)
    monkeypatch.setenv("GEMINI_IMAGE_API_KEY", "image-only")
    assert config.gemini_keys() == ["a", "b", "c"]


def test_env_file_is_in_server_folder():
    assert (config.SERVER_ROOT / ".env.example").exists()


def test_only_gemini_is_on_by_default():
    assert config.llm_providers() == ["gemini"]


def test_picking_an_llm_uses_that_llms_model(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDERS", "gemini, claude")
    assert config.model_for("COPY") == ("gemini", "gemini-4-hydrogen")
    assert config.model_for("COPY", "claude") == ("claude", "claude-sonnet-5-5")
    assert config.model_for("SUMMARY", "gemini") == ("gemini", "gemini-3.5-flash-lite")
    assert config.model_for("SUMMARY", "claude") == ("claude", "claude-haiku-5-5")


def test_llm_that_is_off_cannot_be_used():
    with pytest.raises(ValueError, match="claude"):
        config.model_for("COPY", "claude")


def test_wrong_llm_name_in_env_is_reported(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDERS", "gemni")
    with pytest.raises(ValueError, match="gemni"):
        config.llm_providers()


def test_one_ai_can_have_its_own_model(monkeypatch):
    monkeypatch.setenv("GEMINI_MODEL_FAST", "gemini-3.8-flash")
    monkeypatch.setenv("GEMINI_MODEL_BRAND", "gemini-4-neon")
    monkeypatch.setenv("GEMINI_MODEL_COPY", "")
    assert config.model_for("SUMMARY")[1] == "gemini-3.8-flash"
    assert config.model_for("BRAND")[1] == "gemini-4-neon"
    assert config.model_for("COPY")[1] == "gemini-4-hydrogen"


def test_env_example_lists_default_models():
    lines = (config.SERVER_ROOT / ".env.example").read_text(encoding="utf-8").splitlines()
    assert "LLM_PROVIDERS=gemini" in lines
    for provider, models in config.DEFAULT_MODELS.items():
        for level, model in models.items():
            assert f"{provider.upper()}_MODEL_{level}={model}" in lines
