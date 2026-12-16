"""review_bot.py 시험. 가짜 관리자 앱·가짜 Claude만 씁니다 (실제 AI 비용 없음, 지어낸 데이터만).

실행: python -m pytest .github/review -q
"""

import json
import sys
import textwrap
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import review_bot as rb  # noqa: E402

CID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
REQ = {"facts": {"lens": "아세테이트 투명 뿔테", "weight": "21g"}, "shop": {"name": "가상 안경원 가"}}
RES = {"text": "가볍고 투명한 아세테이트 뿔테입니다. 무게는 21g입니다.", "extra": "수상 경력 2024"}


@pytest.fixture
def work(tmp_path, monkeypatch):
    """검토 자료 폴더 하나(시험 하나)를 만들어 둡니다. WORK는 저장소 안이어야 상대경로가 되므로 ROOT도 바꿉니다."""
    monkeypatch.setattr(rb, "ROOT", tmp_path)
    monkeypatch.setattr(rb, "WORK", tmp_path / "review-work")
    d = rb.WORK / "cases" / "harness__copy_basic"
    d.mkdir(parents=True)
    (d / "request.json").write_text(json.dumps(REQ, ensure_ascii=False), encoding="utf-8")
    (d / "response.json").write_text(json.dumps(RES, ensure_ascii=False), encoding="utf-8")
    unit = {"key": "harness__copy_basic", "case": "copy_basic", "item_id": "T3-05", "item": "카피 품질", "track": "T3", "has_output": True,
            "dir": str(d.relative_to(tmp_path)).replace("\\", "/")}
    manifest = {"campaign_id": CID, "round_no": 2, "scope": "round", "run_id": None, "gh_run_id": 7, "cases": ["harness__copy_basic"],
                "units": [unit], "skipped": [], "notes": []}
    (rb.WORK / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
    return unit


def sheet(**kw):
    return {"case": "copy_basic", "item_id": "T3-05", "answer": "yes", "quote_input": "아세테이트 투명 뿔테", "quote_output": "무게는 21g입니다.",
            "severity": None, "note": "근거와 맞음"} | kw


def fake_ask(*answers):
    """ask()를 부를 때마다 앞에서부터 하나씩 돌려줍니다. 마지막 것은 계속 반복."""
    calls = []

    def _ask(prompt, budget="3"):
        calls.append(prompt)
        return answers[min(len(calls) - 1, len(answers) - 1)]

    _ask.calls = calls
    return _ask


# ── 규칙: 인용 없는 예는 통과가 아님 ──────────────────────────────────────────
def test_yes_with_real_quotes_stays_yes(work, monkeypatch):
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet()], "findings": []}))
    res = rb.review_round()
    assert res["sheets"][0]["answer"] == "yes" and res["verdict"] == "pass"


@pytest.mark.parametrize("kw", [{"quote_input": None, "quote_output": None}, {"quote_input": "", "quote_output": "  "}])
def test_yes_without_quote_is_hold(work, monkeypatch, kw):
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet(**kw)], "findings": []}))
    res = rb.review_round()
    assert res["sheets"][0]["answer"] == "hold" and res["verdict"] == "hold"
    assert "통과로 세지 않음" in res["sheets"][0]["note"]


def test_yes_with_made_up_quote_is_hold(work, monkeypatch):
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet(quote_input="입력에 없는 문장", quote_output="답에도 없는 문장")], "findings": []}))
    s = rb.review_round()["sheets"][0]
    assert s["answer"] == "hold" and s["quote_input"] is None and s["quote_output"] is None


def test_one_good_quote_is_enough_but_bad_one_is_dropped(work, monkeypatch):
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet(quote_input="지어낸 입력")], "findings": []}))
    s = rb.review_round()["sheets"][0]
    assert s["answer"] == "yes" and s["quote_input"] is None and s["quote_output"] == "무게는 21g입니다."


def test_quotes_are_capped_at_200(work, monkeypatch):
    (rb.ROOT / work["dir"] / "response.json").write_text(json.dumps({"text": "가" * 500}), encoding="utf-8")
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet(quote_input=None, quote_output="가" * 500)], "findings": []}))
    s = rb.review_round()["sheets"][0]
    assert len(s["quote_output"]) == 200 and s["answer"] == "yes"


def test_missing_sheet_is_hold(work, monkeypatch):
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [], "findings": []}))
    s = rb.review_round()["sheets"][0]
    assert s["answer"] == "hold" and "보류" in s["note"]


def test_unreadable_model_output_is_hold_not_pass(work, monkeypatch):
    monkeypatch.setattr(rb, "ask", fake_ask(None))
    res = rb.review_round()
    assert res["sheets"][0]["answer"] == "hold" and res["verdict"] == "hold"


# ── 규칙: 심각은 다시 한 번 ───────────────────────────────────────────────────
CRIT = sheet(answer="no", severity="critical", quote_output="수상 경력 2024", quote_input=None, note="입력에 없는 수상 이력")


def test_critical_confirmed_when_both_times_critical(work, monkeypatch):
    ask = fake_ask({"sheets": [CRIT], "findings": [{"item_id": "T3-05", "case": "copy_basic", "severity": "critical", "what": "지어낸 수상"}]})
    monkeypatch.setattr(rb, "ask", ask)
    res = rb.review_round()
    assert len(ask.calls) == 2 and "이전 판단 없이" in ask.calls[1] and "입력에 없는 수상 이력" not in ask.calls[1]  # 처음 판단을 숨김
    assert res["rechecks"][0]["recheck"] is True and res["rechecks"][0]["answer"] == "no" and res["rechecks"][0]["severity"] == "critical"
    assert res["verdict"] == "fail" and res["counts"]["critical_confirmed"] == 1
    assert res["findings"][0]["severity"] == "critical"


def test_critical_split_goes_to_hold_for_human(work, monkeypatch):
    ask = fake_ask({"sheets": [CRIT], "findings": [{"item_id": "T3-05", "case": "copy_basic", "severity": "critical", "what": "지어낸 수상"}]},
                   {"sheets": [sheet()], "findings": []})
    monkeypatch.setattr(rb, "ask", ask)
    res = rb.review_round()
    assert res["rechecks"][0]["answer"] == "hold" and "사람이 봄" in res["rechecks"][0]["note"]
    assert res["verdict"] == "hold" and res["counts"]["critical_unconfirmed"] == 1
    assert res["findings"][0]["severity"] == "warn"  # 확정 안 된 심각은 낮춤


def test_critical_without_evidence_is_lowered_and_not_rechecked(work, monkeypatch):
    ask = fake_ask({"sheets": [sheet(answer="no", severity="critical", quote_input=None, quote_output=None)], "findings": []})
    monkeypatch.setattr(rb, "ask", ask)
    res = rb.review_round()
    assert len(ask.calls) == 1 and res["sheets"][0]["severity"] == "warn" and res["verdict"] == "fail"


# ── 줄 단위 대조 ──────────────────────────────────────────────────────────────
def test_unsupported_numbers_found():
    assert rb.unsupported_numbers(REQ, {"t": "무게는 21g, 가격은 39,000원"}) == ["39000"]
    assert rb.unsupported_numbers(REQ, {"t": "무게는 21g"}) == []


# ── 종합·UI ───────────────────────────────────────────────────────────────────
def test_final_matrix_rules():
    items = [{"id": "T1-01", "title": "a", "rule": "10/10", "importance": "must", "ready": True},
             {"id": "T1-02", "title": "b", "rule": ">=8/10+no_critical", "importance": "must", "ready": True},
             {"id": "T9-01", "title": "c", "rule": "10/10", "importance": "must", "ready": False}]
    rounds = {n: [{"item_id": "T1-01", "result": "pass" if n != 4 else "hold"}, {"item_id": "T1-02", "result": "pass" if n <= 8 else "fail"}]
              for n in range(1, 11)}
    m = {r["id"]: r for r in rb.final_matrix(items, rounds)}
    assert m["T1-01"]["met"] is False and m["T1-01"]["flaky"] is True      # 보류 1번 = 10/10 아님
    assert m["T1-02"]["met"] is True                                       # 8/10
    assert m["T9-01"]["met"] is None                                       # 미구현은 실패로 세지 않음


def test_ui_verdict_rules(work, monkeypatch):
    shots = {1280: "a.png", 768: "b.png", 375: "c.png"}
    man = json.loads((rb.WORK / "manifest.json").read_text(encoding="utf-8")) | {"scope": "ui", "ui": [{"web": "web", "screen": "home", "shots": shots}]}
    (rb.WORK / "manifest.json").write_text(json.dumps(man), encoding="utf-8")
    good = {k: 4 for k in rb.UI_AXES}
    designer = {"by_viewport": {str(v): {"scores": good, "findings": []} for v in shots}}
    monkeypatch.setattr(rb, "ask", fake_ask(designer, {"task_result": "pass", "findings": []}))
    assert rb.review_ui()["verdict"] == "pass"
    low = {"by_viewport": {str(v): {"scores": good | {"반응형": 2}, "findings": [{"severity": "warn", "where": "375", "what": "넘침"}]} for v in shots}}
    monkeypatch.setattr(rb, "ask", fake_ask(low, {"task_result": "pass", "findings": []}))
    res = rb.review_ui()
    assert res["verdict"] == "fail" and any(r["scores"].get("반응형") == 2 for r in res["ui_rows"])
    monkeypatch.setattr(rb, "ask", fake_ask(designer, {"task_result": "fail", "findings": [{"severity": "critical", "where": "x", "what": "막힘"}]}))
    assert rb.review_ui()["verdict"] == "fail"


# ── 첫 라운드 보정: 판정을 내보내지 않음 ───────────────────────────────────────
def test_round1_hides_verdict_from_logs_and_files(work, monkeypatch, capsys):
    man = json.loads((rb.WORK / "manifest.json").read_text(encoding="utf-8")) | {"round_no": 1}
    (rb.WORK / "manifest.json").write_text(json.dumps(man), encoding="utf-8")
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [CRIT], "findings": []}, {"sheets": [CRIT], "findings": []}))
    sent = []
    monkeypatch.setattr(rb, "api", lambda m, p, b=None: sent.append((m, p, b)) or {"id": 1, "no_evidence": 0})
    rb.review()
    rb.post()
    out = capsys.readouterr().out
    assert "critical" not in out and "fail" not in out and "no_evidence" not in out and "아니오" not in out
    assert not (rb.WORK / "result.json").exists()          # artifact로 올라갈 파일을 남기지 않음
    assert sent and sent[0][1] == "/api/reviews" and sent[0][2]["verdict"] == "fail"   # 저장은 함 (관리자 웹이 숨김)


def test_round2_logs_counts(work, monkeypatch, capsys):
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet()], "findings": []}))
    rb.review()
    assert '"yes": 1' in capsys.readouterr().out and (rb.WORK / "result.json").exists()


def test_post_sends_run_id_only_when_known(work, monkeypatch):
    """검토 실행 줄 id(run_id)가 있으면 본문에 실어 관리자 앱이 그 줄을 끝내게 하고, 없으면 지금처럼 보내지 않음."""
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [sheet()], "findings": []}))
    rb.review()
    sent = []
    monkeypatch.setattr(rb, "api", lambda m, p, b=None: sent.append(b) or {"id": 1, "no_evidence": 0})
    rb.post()
    assert "run_id" not in sent[0]
    man = json.loads((rb.WORK / "manifest.json").read_text(encoding="utf-8")) | {"run_id": "11111111-1111-4111-8111-111111111111"}
    (rb.WORK / "manifest.json").write_text(json.dumps(man), encoding="utf-8")
    sent.clear()
    rb.post()
    assert sent[0]["run_id"] == man["run_id"]


# ── 관리자 앱과 맞는 모양 ──────────────────────────────────────────────────────
def test_post_body_matches_admin_models(work, monkeypatch):
    models = pytest.importorskip("fastapi") and pytest.importorskip("pydantic")  # noqa: F841
    admin = Path(__file__).resolve().parents[2] / "apps" / "admin"
    if not (admin / "src" / "api" / "reviews.py").exists():
        pytest.skip("관리자 앱 없음")
    monkeypatch.syspath_prepend(str(admin))
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    try:
        from src.api.reviews import Review, UiRow
    except Exception as e:  # 관리자 앱 의존성이 이 환경에 없으면 건너뜀
        pytest.skip(f"관리자 앱을 불러올 수 없음: {e.__class__.__name__}")
    monkeypatch.setattr(rb, "ask", fake_ask({"sheets": [CRIT], "findings": [{"item_id": "T3-05", "case": "copy_basic", "severity": "critical", "what": "x"}]}))
    rb.review()
    sent = []
    monkeypatch.setattr(rb, "api", lambda m, p, b=None: sent.append((p, b)) or {"id": 1, "no_evidence": 0})
    rb.post()
    assert [p for p, _ in sent] == ["/api/reviews", "/api/reviews"]
    for _, body in sent:
        Review(**body)
    assert sent[0][1]["scope"] == "round" and sent[1][1]["scope"] == "recheck" and sent[1][1]["sheets"][0]["recheck"] is True
    UiRow(campaign_id=CID, round_no=0, web="web", screen="home", viewport=1280, role="designer", scores={"위계": 4}, findings=[], shot_ref="a.png")


# ── claude 부르기: 읽기 전용 도구, 읽을 수 없으면 다시 한 번, 그래도 안 되면 None ──────────────
def fake_claude(tmp_path: Path, outputs: list[str]) -> str:
    script = tmp_path / "fake_claude.py"
    state = tmp_path / "n.txt"
    state.write_text("0")
    script.write_text(textwrap.dedent(f"""
        import json, sys
        n = int(open({str(state)!r}).read()); open({str(state)!r}, "w").write(str(n + 1))
        open({str(tmp_path / 'argv.json')!r}, "w").write(json.dumps(sys.argv[1:]))
        sys.stdin.read()
        out = {outputs!r}
        print(json.dumps({{"type": "result", "result": out[min(n, len(out) - 1)]}}))
    """), encoding="utf-8")
    return f'"{sys.executable}" "{script}"'


def test_ask_uses_read_only_tools_and_parses_fenced_json(tmp_path, monkeypatch):
    monkeypatch.setenv("CLAUDE_BIN", fake_claude(tmp_path, ['설명\n```json\n{"sheets": []}\n```']))
    assert rb.ask("프롬프트") == {"sheets": []}
    argv = json.loads((tmp_path / "argv.json").read_text())
    assert argv[argv.index("--tools") + 1] == "Read,Grep,Glob" and "-p" in argv and "--no-session-persistence" in argv


def test_ask_retries_once_then_gives_up(tmp_path, monkeypatch):
    monkeypatch.setenv("CLAUDE_BIN", fake_claude(tmp_path, ["JSON 아님", '{"ok": 1}']))
    assert rb.ask("x") == {"ok": 1}
    monkeypatch.setenv("CLAUDE_BIN", fake_claude(tmp_path, ["아님", "아님"]))
    assert rb.ask("x") is None


# ── 자료 만들기: 가짜 관리자 앱·가짜 gh ──────────────────────────────────────────
def test_prepare_builds_units_from_bundle(tmp_path, monkeypatch):
    monkeypatch.setattr(rb, "ROOT", tmp_path)
    monkeypatch.setattr(rb, "WORK", tmp_path / "review-work")
    items = {"criteria_version": "check_items_v1", "items": [
        {"id": "T3-05", "title": "카피 품질", "methods": ["H", "R"], "case_names": ["copy_basic"], "rule": ">=8/10+no_critical", "importance": "must", "ready": True, "track": "T3"},
        {"id": "T3-06", "title": "형식", "methods": ["H"], "case_names": ["copy_basic", "copy_form"], "rule": ">=9/10", "importance": "must", "ready": True, "track": "T3"}]}
    monkeypatch.setattr(rb, "load_items", lambda: items)
    for k, v in {"RUN_ID": "", "CAMPAIGN_ID": CID, "ROUND_NO": "2", "SCOPE": "round"}.items():
        monkeypatch.setenv(k, v)
    bundle = {"campaign": {"criteria_version": "check_items_v1", "rounds_planned": 10},
              "runs": [{"id": "r1", "kind": "harness", "gh_run_id": 11}, {"id": "r2", "kind": "e2e", "gh_run_id": 12}, {"id": "r3", "kind": "review", "gh_run_id": 13}],
              "cases": [{"run_id": "r1", "name": "copy_basic", "status": "passed", "message": "", "detail": {"checks": []}},
                        {"run_id": "r1", "name": "copy_form", "status": "unimpl", "detail": {}},
                        {"run_id": "r2", "name": "login_flow", "status": "passed", "detail": {"items": ["T7-01"], "shots": []}}]}
    monkeypatch.setattr(rb, "api", lambda m, p, b=None: bundle)

    def fake_download(gh, dest):
        dest.mkdir(parents=True, exist_ok=True)
        if gh == 11:
            (dest / "harness-out.json").write_text(json.dumps({"cases": {"copy_basic": {"request": REQ, "response": RES}}}, ensure_ascii=False), encoding="utf-8")
        return True

    monkeypatch.setattr(rb, "download", fake_download)
    rb.prepare()
    m = json.loads((rb.WORK / "manifest.json").read_text(encoding="utf-8"))
    assert [(u["case"], u["item_id"]) for u in m["units"]] == [("copy_basic", "T3-05")]   # R 기준만, unimpl·캡처 없는 화면 시험은 뺌
    d = rb.WORK / "cases" / "harness__copy_basic"
    assert json.loads((d / "response.json").read_text(encoding="utf-8")) == RES
    assert json.loads((d / "case.json").read_text(encoding="utf-8"))["number_check"] == ["2024"]   # 입력에 없는 숫자 표시


def test_redact_hides_token_shapes_and_env_values(monkeypatch):
    monkeypatch.setenv("REVIEW_BOT_TOKEN", "abcdefgh12345678")
    out = rb.clip("키 sk-ant-api03-ABCDEFGHIJKL 와 abcdefgh12345678 와 ghp_" + "a" * 30, 300)
    assert "sk-ant" not in out and "abcdefgh12345678" not in out and "ghp_" not in out


def test_ask_drops_robot_tokens_and_denies_proc(tmp_path, monkeypatch):
    monkeypatch.setenv("CLAUDE_BIN", fake_claude(tmp_path, ['{"a": 1}']))
    monkeypatch.setenv("REVIEW_BOT_TOKEN", "x" * 12)
    rb.ask("p")
    argv = json.loads((tmp_path / "argv.json").read_text())
    assert "Read(//proc/**)" in argv and "Grep(//proc/**)" in argv and "Glob(//proc/**)" in argv and "Bash" in argv


def test_api_key_goes_to_helper_file_not_env(tmp_path, monkeypatch):
    monkeypatch.setenv("CLAUDE_BIN", fake_claude(tmp_path, ['{"a": 1}']))
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-ant-test-0123456789")
    rb.ask("p")
    argv = json.loads((tmp_path / "argv.json").read_text())
    settings = json.loads(argv[argv.index("--settings") + 1])
    assert "apiKeyHelper" in settings and "sk-ant" not in json.dumps(argv)


def test_selftest_fails_closed(tmp_path, monkeypatch):
    monkeypatch.setattr(rb, "ask", lambda p, budget="3": {"seen": "canary-x"} if False else None)
    with pytest.raises(SystemExit):
        rb.selftest()
    monkeypatch.setattr(rb, "ask", lambda p, budget="3": {"seen": ""})
    rb.selftest()
    monkeypatch.setattr(rb, "ask", lambda p, budget="3": {"seen": "canary-" + __import__("os").environ["REVIEW_SELFTEST_CANARY"][7:]})
    with pytest.raises(SystemExit):
        rb.selftest()
