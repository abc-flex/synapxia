"""Auth contract tests — covers Constitution Principle II (contract stability)."""
import asyncio
from types import SimpleNamespace

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool
from sqlmodel import Session, SQLModel, create_engine

from app.admin.internal.models import User
from app.auth.routes import get_jwt_strategy
from app.internal.dependencies import get_async_session
from app.main import app


def test_login_missing_credentials_returns_422(client):
    """Empty POST to login must return 422 (missing required form fields)."""
    r = client.post("/api/auth/login", data={})
    assert r.status_code == 422


def test_login_wrong_password_returns_400(client):
    """Non-existent user / wrong password returns fastapi-users' 400
    LOGIN_BAD_CREDENTIALS (not 401, not 500) — the contract the UI reads."""
    r = client.post(
        "/api/auth/login",
        data={"username": "no-such-user@example.com", "password": "wrongpassword"},
    )
    assert r.status_code == 400


def test_me_without_token_returns_401(client):
    """GET /api/auth/me without a bearer token must return 401."""
    r = client.get("/api/auth/me")
    assert r.status_code == 401


def test_me_with_invalid_token_returns_401(client):
    """GET /api/auth/me with a malformed token must return 401, not 500."""
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
    assert r.status_code == 401


def test_login_response_shape_on_failure(client):
    """A failed login keeps fastapi-users' native shape: {"detail": "LOGIN_BAD_CREDENTIALS"}
    (auth routes are outside the {data, error, meta} envelope)."""
    r = client.post(
        "/api/auth/login",
        data={"username": "ghost@example.com", "password": "nope"},
    )
    assert r.status_code == 400
    assert r.json() == {"detail": "LOGIN_BAD_CREDENTIALS"}


def test_cookie_login_failure_has_the_same_contract(client):
    """The UI logs in through /api/auth/cookie/login; it must fail the same way."""
    r = client.post(
        "/api/auth/cookie/login",
        data={"username": "ghost@example.com", "password": "nope"},
    )
    assert r.status_code == 400
    assert r.json() == {"detail": "LOGIN_BAD_CREDENTIALS"}


class _FakeRefreshStrategy:
    """Stands in for the DB-backed refresh strategy: accepts "good-refresh"."""

    def __init__(self, user):
        self.user = user

    async def read_token(self, token, user_manager):
        return self.user if token == "good-refresh" else None


def _with_refresh_user(user):
    from app.auth.routes import get_refresh_strategy
    from app.main import app

    app.dependency_overrides[get_refresh_strategy] = lambda: _FakeRefreshStrategy(user)


def test_refresh_renews_the_auth_cookie(client):
    """The browser authenticates only through the `auth_token` cookie, so
    POST /api/auth/refresh must renew it; the body keeps its contract."""
    from types import SimpleNamespace

    _with_refresh_user(SimpleNamespace(id=7, is_active=True))
    r = client.post("/api/auth/refresh", headers={"Authorization": "Bearer good-refresh"})
    assert r.status_code == 200
    body = r.json()
    assert body["token_type"] == "bearer"
    assert r.cookies.get("auth_token") == body["access_token"]
    set_cookie = r.headers["set-cookie"].lower()
    assert "httponly" in set_cookie and "path=/" in set_cookie


def test_refresh_with_bad_token_sets_no_cookie(client):
    from types import SimpleNamespace

    _with_refresh_user(SimpleNamespace(id=7, is_active=True))
    r = client.post("/api/auth/refresh", headers={"Authorization": "Bearer nope"})
    assert r.status_code == 401
    assert "auth_token" not in r.cookies


def test_there_is_no_self_registration(client):
    """Accounts are created by an administrator (POST /api/users/), never by an
    anonymous caller, who could otherwise pick their own profile."""
    r = client.post(
        "/api/auth/register",
        json={
            "username": "intruder",
            "email": "intruder@example.com",
            "password": "SecurePass123!",
            "first_name": "In",
            "last_name": "Truder",
            "profile": "ADMINISTRATOR",
            "unit": "GEN_AI",
        },
    )
    assert r.status_code in (404, 405)
    assert "/api/auth/register" not in client.get("/openapi.json").json()["paths"]


# ---- PATCH /api/auth/me: own data yes, own access rights no ----

@pytest.fixture(name="auth_db")
def auth_db_fixture(client, tmp_path):
    """A writable auth database with a collaborator and a superuser. Returns
    (headers_for, read_user)."""
    db_file = tmp_path / "auth.db"
    engine = create_engine(f"sqlite:///{db_file}")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as s:
        for id_, name, is_super in ((1, "colla", False), (2, "root", True)):
            s.add(User(
                id=id_, username=name, email=f"{name}@example.com", password_hash="x",
                first_name="First", last_name="Last", profile="COLLABORATOR", unit="ENG",
                is_active=True, is_superuser=is_super,
            ))
        s.commit()

    async_engine = create_async_engine(f"sqlite+aiosqlite:///{db_file}", poolclass=NullPool)

    async def _session():
        async with AsyncSession(async_engine, expire_on_commit=False) as s:
            yield s

    app.dependency_overrides[get_async_session] = _session

    def headers_for(user_id):
        token = asyncio.run(get_jwt_strategy().write_token(SimpleNamespace(id=user_id)))
        return {"Authorization": f"Bearer {token}"}

    def read_user(user_id):
        with Session(engine) as s:
            return s.get(User, user_id)

    return headers_for, read_user


def test_user_cannot_change_their_own_profile_or_unit(client, auth_db):
    headers_for, read_user = auth_db
    r = client.patch(
        "/api/auth/me",
        headers=headers_for(1),
        json={"first_name": "New", "profile": "ADMINISTRATOR", "unit": "GEN_AI", "is_superuser": True},
    )
    assert r.status_code == 200
    assert r.json()["first_name"] == "New"
    assert (r.json()["profile"], r.json()["unit"]) == ("COLLABORATOR", "ENG")
    user = read_user(1)
    assert (user.first_name, user.profile, user.unit) == ("New", "COLLABORATOR", "ENG")
    assert user.is_superuser is False


def test_superuser_can_still_change_another_users_profile(client, auth_db):
    headers_for, read_user = auth_db
    body = {"profile": "REVIEWER", "unit": "GEN_AI"}
    assert client.patch("/api/auth/1", headers=headers_for(1), json=body).status_code == 403
    assert read_user(1).profile == "COLLABORATOR"
    assert client.patch("/api/auth/1", headers=headers_for(2), json=body).status_code == 200
    assert (read_user(1).profile, read_user(1).unit) == ("REVIEWER", "GEN_AI")
