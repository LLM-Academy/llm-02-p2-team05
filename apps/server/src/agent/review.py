"""검수 AI: 글을 쓰는 AI의 답을 Gemini에 한 번 더 보여 줍니다. 모든 AI가 이 함수 하나를 씁니다.

코드 검사(rules.py)는 숫자, 금지어, 목록처럼 규칙으로 정할 수 있는 것만 거릅니다.
검수 AI는 그다음, 자료에 없는 말, 근거와 다른 값, 근거가 말을 뒷받침하지 못하는 것을 봅니다.
검수가 안 되면(횟수 초과 등) 통과로 치지 않고 checked=False를 돌려줘 화면이 알리게 합니다."""

from src.agent import llm

SHAPE = {"problems": [{"n": "lines의 번호 (숫자)", "why": "이유 한 줄"}]}


def review(task: str, facts, lines: list[dict], how: str = "", smart: bool = False, parts: list[dict] | None = None) -> tuple[dict[int, str], bool]:
    """lines를 facts에 비춰 검수합니다. (걸린 줄 번호 → 이유, 검수했는지)를 돌려줍니다.

    task: 어느 AI의 글인지 (기록과 화면용). how: 그 AI에서 더 볼 점. parts: 사진·PDF처럼 글이 기댄 파일."""
    if not lines:
        return {}, True
    data = {"task": task, "how": how, "facts": facts, "lines": [{"n": i, **x} for i, x in enumerate(lines)]}
    try:
        found = llm.ask("review", data, SHAPE, smart=smart, parts=parts)["problems"]
    except llm.AIError:
        llm.tell("review", task=task, checked=False)
        return {}, False
    bad = {int(b["n"]): str(b.get("why") or "근거를 확인하지 못함")[:80]
           for b in found if str(b.get("n", "")).isdigit() and int(b["n"]) < len(lines)}
    llm.tell("review", task=task, checked=True, problems=len(bad))
    return bad, True
