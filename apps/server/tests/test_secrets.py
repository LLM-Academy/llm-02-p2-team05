"""관리자 앱은 브랜드 웹(4sight)과 같은 Vercel 프로젝트에 붙어 환경 변수를 함께 씁니다.
그래서 사용자 쪽 AI 서버 코드가 관리자용 비밀 값의 이름을 아예 읽지 않는지 확인합니다."""

from pathlib import Path

ADMIN_ONLY = ("SUPABASE_SECRET_KEY", "GITHUB_TOKEN", "TEST_REPORT_TOKEN", "ADMIN_USER_IDS", "TEST_ACCOUNT_PASSWORD")


def test_server_code_never_reads_admin_secrets():
    src = Path(__file__).resolve().parents[1] / "src"
    found = [(p.name, k) for p in src.rglob("*.py") for k in ADMIN_ONLY if k in p.read_text(encoding="utf-8")]
    assert found == []
