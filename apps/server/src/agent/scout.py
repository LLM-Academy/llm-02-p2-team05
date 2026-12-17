"""에이전트가 도구를 스스로 부르는 짧은 반복 (읽기·추천이 씁니다). 뼈대는 고정이고, 이 반복은 "더 알아볼 것이 있나"를 AI가 정하는 자리입니다.

AI는 부를 도구와 인자만 정합니다. 허용 목록·같은 호출 반복·횟수 상한은 Toolbox(코드)가 막고, 도구 오류는 결과로 돌려줘 AI가 알게 합니다.
"""

from src.agent import llm, rules, tools

MAX_ROUNDS = 2
PER_ROUND = 3


def run_tools(box: tools.Toolbox, calls: list, found: list[dict]) -> None:
    """AI가 고른 호출을 Toolbox로 부르고 결과를 found에 덧붙입니다."""
    for c in (calls or [])[:PER_ROUND]:
        name = str(c.get("tool") or "")
        args = {k: str(c[k])[:200] for k in ("query", "k", "file", "region") if c.get(k) not in (None, "") and k in (tools.TOOLS[name].args if name in tools.TOOLS else {})}
        try:
            found.append({"tool": name, "args": args, "result": box.call(name, args)})
        except tools.ToolError as e:
            found.append({"tool": name, "args": args, "result": {"ok": False, "error": str(e)}})


def collect(prompt: str, base: dict, box: tools.Toolbox, allowed: set[str], purpose: str, smart: bool = False) -> list[dict]:
    """더 알아볼 것이 있으면 도구를 불러 자료(found)를 모읍니다. AI가 안 되면 빈 목록 (뼈대는 도구 없이도 돌아감)."""
    found: list[dict] = []
    shape = {"calls": [{"tool": tuple(sorted(allowed)), "query": "찾을 내용", "k": "개수 (숫자 글자, 선택)"}], "done": bool}
    try:
        for rnd in range(1, MAX_ROUNDS + 1):
            out = llm.ask(prompt, rules.mask_all({**base, "purpose": purpose, "tools": tools.catalog_for_planner(allowed), "found": found, "round": rnd}), shape, smart=smart)
            calls = [] if rnd == MAX_ROUNDS else out.get("calls") or []
            if out.get("done") or not calls:
                break
            run_tools(box, calls, found)
    except llm.AIError:
        pass
    return found
