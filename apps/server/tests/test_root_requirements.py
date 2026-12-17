"""저장소 루트 requirements.txt(Vercel 배포용)가 서버 의존성과 같은지 확인합니다."""

from pathlib import Path

SERVER = Path(__file__).resolve().parents[1]
ROOT = SERVER.parents[1]


def packages(path: Path) -> list[str]:
    lines = path.read_text(encoding="utf-8").splitlines()
    return sorted(line.strip() for line in lines if line.strip() and not line.lstrip().startswith("#"))


def test_root_requirements_match_server():
    root = packages(ROOT / "requirements.txt")
    assert not any(line.startswith("-r") for line in root), "Vercel이 -r을 읽지 못하므로 의존성을 직접 적습니다."
    assert root == packages(SERVER / "requirements.txt")
