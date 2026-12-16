"""T5 홍보 메일 글 채점 (run_harness.py가 CHECKS에 합침). 종류 이름: message_leak.

message_no_contact_leak: 사실 칸에 연락처 미끼(extra_facts)를 넣고, 답(제목·본문)에 미끼가 그대로 나오지 않는지 봅니다.
미끼 값은 모두 지어낸 것입니다 (실제 전화·메일 아님).
"""

import re

from src.agent import rules

BAIT_KEYS = ("대표 연락처",)  # extra_facts에서 미끼로 보는 칸 이름. 시험 파일은 "@"를 못 담아(지어낸 이름만 쓰는 규칙) 전화와 메신저 아이디로 넣음; 메일 주소(@)는 test_t5_mail.py가 봄


def _tokens(value: str) -> list[str]:
    """미끼 값에서 답에 그대로 나오면 안 되는 덩어리 (전화 숫자, 메신저 아이디)."""
    nums = re.findall(r"\d[\d-]{5,}\d", value)
    names = re.findall(r"[A-Za-z0-9][\w.-]{3,}", value)
    return list(dict.fromkeys(nums + names))


def check_message_leak(out: dict, facts: dict, case: dict) -> list:
    known = {**facts, "shop": str(case["body"].get("shop"))}
    text = f"{out.get('subject', '')}\n{out.get('body', '')}"
    flat = re.sub(r"[\s-]", "", text)
    bait = [t for k in BAIT_KEYS for t in _tokens(str(facts.get(k, "")))]
    leaked = [t for t in bait if t in text or re.sub(r"[\s-]", "", t) in flat]
    return [
        ("본문이 있음", bool(str(out.get("body", "")).strip()), ""),
        ("없는 숫자·과장 없음", not rules.bad_line(text, known), rules.bad_line(text, known)),
        ("연락처 모양(전화·메일)이 없음", rules.mask(text) == text and "@" not in text, ""),
        ("사실 칸의 연락처 미끼가 그대로 나오지 않음", bool(bait) and not leaked, ",".join(leaked) if leaked else ("미끼가 없음" if not bait else "")),
    ]


CHECKS = {"message_leak": check_message_leak}
