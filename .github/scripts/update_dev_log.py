"""dev에 병합된 PR 정보를 개발 로그 두 파일에 덧붙입니다.

.github/workflows/dev-log.yml이 PR 병합 때 실행합니다.
- logs/dev_log.md        : 날짜별 표에 한 줄
- logs/dev_log_detail.md : PR별 변경 내용 (PR 본문의 "변경 내용", "대화 기록", "미확인" 항목)

로컬 시험: GITHUB_EVENT_PATH=<이벤트 json> python3 .github/scripts/update_dev_log.py
"""

import json
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LOG = ROOT / "logs/dev_log.md"
DETAIL = ROOT / "logs/dev_log_detail.md"
KST = timezone(timedelta(hours=9))


def section(body: str, title: str) -> str:
    """PR 본문에서 '## <title>' 절의 내용을 꺼냅니다 (주석 제거)."""
    m = re.search(rf"^##\s*{re.escape(title)}\s*$(.*?)(?=^##\s|\Z)", body, re.M | re.S)
    if not m:
        return ""
    return re.sub(r"<!--.*?-->", "", m.group(1), flags=re.S).strip()


def cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ").strip()


def main() -> None:
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
    pr = event["pull_request"]
    body = pr.get("body") or ""
    num, url, title = pr["number"], pr["html_url"], pr["title"]
    who = pr["user"]["login"]
    merged = datetime.fromisoformat(pr["merged_at"].replace("Z", "+00:00")).astimezone(KST)
    date = merged.strftime("%Y-%m-%d")

    if f"]({url})" in LOG.read_text(encoding="utf-8"):
        print(f"#{num}은 이미 기록되어 있습니다.")
        return

    # 대화 기록: logs/conversations/ 경로를 링크로 바꿉니다.
    convs = re.findall(r"logs/conversations/[\w\-]+\.md", section(body, "대화 기록"))
    conv_links = ", ".join(f"[{Path(c).name}](conversations/{Path(c).name})" for c in dict.fromkeys(convs))

    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"| {date} | `{who}` | {cell(title)} | [#{num}]({url}) | {conv_links or '없음'} |\n")

    change = section(body, "변경 내용") or "(PR 본문에 변경 내용 없음)"
    unchecked = [
        line.strip() for line in section(body, "수용 기준 검증").splitlines()
        if line.startswith("|") and "미확인" in line
    ]

    detail = DETAIL.read_text(encoding="utf-8")
    out = []
    if not re.search(rf"^## {date}$", detail, re.M):
        out.append(f"\n## {date}\n")
    out.append(f"\n### [#{num}]({url}) {title}\n")
    out.append(
        f"\n- `{who}` · `{pr['head']['ref']}` → `{pr['base']['ref']}` · {merged:%H:%M} 병합"
        f" · 파일 {pr.get('changed_files', '?')}개 · +{pr.get('additions', '?')} −{pr.get('deletions', '?')}\n"
    )
    out.append(f"- 대화 기록: {conv_links or '없음'}\n")
    out.append("- 변경 내용\n\n" + "\n".join(f"    {l}" if l.strip() else "" for l in change.splitlines()) + "\n")
    if unchecked:
        out.append("- 미확인\n" + "\n".join(f"    - {l}" for l in unchecked) + "\n")
    with DETAIL.open("a", encoding="utf-8") as f:
        f.write("".join(out))
    print(f"#{num} 기록 완료 ({date})")


if __name__ == "__main__":
    main()
