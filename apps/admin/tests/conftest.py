"""테스트용 가짜 Supabase·GitHub. 실제 Supabase와 GitHub를 부르지 않습니다."""

import uuid

import pytest
from fastapi.testclient import TestClient

from src import github, supabase
from src.main import app

ADMIN = "11111111-1111-1111-1111-111111111111"
OTHER = "22222222-2222-2222-2222-222222222222"


DEFAULTS = {"test_campaigns": {"status": "running", "rounds_planned": 10, "verdict": None, "approved_at": None, "approved_by": None,
                               "started_at": "2026-12-16T00:00:00+00:00", "finished_at": None},
            "test_runs": {"status": "queued", "passed": 0, "failed": 0, "started_at": "2026-12-16T00:00:00+00:00"},
            "test_reviews": {"created_at": "2026-12-16T00:00:00+00:00"}, "ui_reviews": {"at": "2026-12-16T00:00:00+00:00"}}


class FakeDB:
    def __init__(self):
        self.tables: dict[str, list[dict]] = {}
        self.users: list[dict] = []
        self.files: dict[str, list[dict]] = {}
        self.removed: list[str] = []
        self.dispatched: list[tuple] = []

    @staticmethod
    def _match(row: dict, params: dict) -> bool:
        for k, v in params.items():
            if k in ("select", "order", "limit", "offset"):
                continue
            op, _, val = v.partition(".")
            cell = row.get(k)
            if op == "eq" and str(cell) != val:
                return False
            if op == "gte" and not (cell is not None and str(cell) >= val):
                return False
            if op == "lt" and not (cell is not None and str(cell) < val):
                return False
            if op == "in" and str(cell) not in val.strip("()").split(","):
                return False
        return True

    def select(self, table, params):
        rows = [dict(r) for r in self.tables.get(table, []) if self._match(r, params)]
        if order := params.get("order"):
            col, _, way = order.partition(".")
            rows.sort(key=lambda r: (0, r[col], "") if isinstance(r.get(col), int) else (1, 0, str(r.get(col))), reverse=way == "desc")
        return rows[int(params.get("offset", 0)):][: int(params.get("limit", 10_000))]

    def count(self, table, params=None):
        return len(self.select(table, params or {}))

    def insert(self, table, rows):
        rows = rows if isinstance(rows, list) else [rows]
        out = []
        for r in rows:
            r = dict(r)
            # 실제 표처럼: test_runs는 uuid, 나머지(identity)는 1부터 늘어나는 숫자
            r.setdefault("id", str(uuid.uuid4()) if table in ("test_runs", "test_campaigns") else len(self.tables.get(table, [])) + 1)
            for k, v in DEFAULTS.get(table, {}).items():  # 실제 표의 default 값
                r.setdefault(k, v)
            self.tables.setdefault(table, []).append(r)
            out.append(r)
        return out

    def upsert(self, table, rows, on_conflict):
        keys = on_conflict.split(",")
        out = []
        for r in rows if isinstance(rows, list) else [rows]:
            old = next((x for x in self.tables.get(table, []) if all(str(x.get(k)) == str(r.get(k)) for k in keys)), None)
            if old:
                old.update(r)
                out.append(old)
            else:
                out += self.insert(table, r)
        return out

    def update(self, table, params, values):
        for r in self.tables.get(table, []):
            if self._match(r, params):
                r.update(values)

    def delete(self, table, params):
        if not params:
            raise ValueError
        keep = [r for r in self.tables.get(table, []) if not self._match(r, params)]
        n = len(self.tables.get(table, [])) - len(keep)
        self.tables[table] = keep
        return n

    def create_user(self, email, password, meta):
        u = {"id": str(uuid.uuid4()), "email": email, "user_metadata": meta, "created_at": "2026-12-14T00:00:00Z"}
        self.users.append(u)
        return u

    def delete_user(self, uid):
        self.users = [u for u in self.users if u["id"] != uid]
        for t in ("shops", "ai_usage"):
            self.tables[t] = [r for r in self.tables.get(t, []) if uid not in (r.get("id"), r.get("user_id"))]

    def generate_link(self, kind, email, redirect_to=""):
        uid = str(uuid.uuid4())
        return {"id": uid, "action_link": f"https://db.example/auth/v1/verify?token=SECRET-LINK-{uid}&type={kind}", "email_otp": "123456"}

    def list_files(self, prefix=""):
        if not prefix:
            return [{"id": None, "name": k} for k in self.files]
        return self.files.get(prefix, [])

    def remove_files(self, paths):
        self.removed += paths


@pytest.fixture
def db(monkeypatch):
    d = FakeDB()
    for name in ("select", "count", "insert", "upsert", "update", "delete", "create_user", "delete_user", "remove_files"):
        monkeypatch.setattr(supabase, name, getattr(d, name))
    monkeypatch.setattr(supabase, "files", d.list_files)
    monkeypatch.setattr(supabase, "users", lambda: d.users)
    monkeypatch.setattr(supabase, "generate_link", d.generate_link)
    monkeypatch.setattr(github, "dispatch", lambda wf, inputs: d.dispatched.append((wf, inputs)))
    monkeypatch.setattr(github, "runs", lambda wf, n=10: [])
    return d


@pytest.fixture
def env(monkeypatch):
    for k in ("ADMIN_LOGIN", "VERCEL", "TEST_ACCOUNT_PASSWORD"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("ADMIN_USER_IDS", ADMIN)
    monkeypatch.setenv("SUPABASE_URL", "https://db.example")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "public")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "secret-value-never-shown")
    monkeypatch.setenv("TEST_EMAIL_DOMAIN", "eyeon.test")
    monkeypatch.setenv("TEST_REPORT_TOKEN", "report-token")
    monkeypatch.setenv("E2E_HOSTS", ".vercel.app")
    monkeypatch.setenv("AI_SERVER_URL", "https://4sight-eyewear.vercel.app")


OWNER, REVIEWER, VIEWER, STRANGER = (f"{n}{n}{n}{n}{n}{n}{n}{n}-0000-0000-0000-000000000000" for n in "abcd")
TOKENS = {"admin": ADMIN, "owner": OWNER, "reviewer": REVIEWER, "viewer": VIEWER, "stranger": STRANGER}


@pytest.fixture
def team(db):
    """팀원 표에 관리자·검토자·보기 한 명씩 (표가 비지 않으므로 비상 열쇠는 꺼짐)."""
    db.tables["admin_members"] = [
        {"user_id": OWNER, "email": "owner@example.com", "display_name": "", "role": "owner", "status": "active"},
        {"user_id": REVIEWER, "email": "reviewer@example.com", "display_name": "", "role": "reviewer", "status": "active"},
        {"user_id": VIEWER, "email": "viewer@example.com", "display_name": "", "role": "viewer", "status": "active"}]
    return db


def as_user(client_app, token):
    c = TestClient(client_app)
    c.headers["Authorization"] = f"Bearer {token}"
    return c


@pytest.fixture
def client(db, env, monkeypatch):
    """ADMIN으로 로그인한 화면."""
    monkeypatch.setattr(supabase, "user_of", lambda token: {"id": TOKENS.get(token, OTHER), "email": f"{token}@example.com"})
    c = TestClient(app)
    c.headers["Authorization"] = "Bearer admin"
    return c
