"""Criteria routes with per-language texts (specs/011-config-translations,
User Story 2 and the contract in contracts/criteria-api.md)."""
from sqlmodel import select

from app.internal.translations import Translation
from app.inits.internal.models import Criteria
from tests.inits_helpers import (
    COLLAB, data, mk_criteria, mk_translation, override, seed_privileges, user,
)

BASE = "/api/criterias"


def _admin(session, can_edit=True):
    seed_privileges(session, options=("CRITERIAS",), can_edit=can_edit)
    override(user(1))


def _rows(session, key):
    return {
        (t.field, t.lang): t
        for t in session.exec(select(Translation).where(Translation.entity_key == key)).all()
    }


# ── Reads ───────────────────────────────────────────────────────────────────


def test_list_and_get_carry_every_language_and_keep_existing_keys(client, session):
    _admin(session, can_edit=False)
    session.add(Criteria(code="A", name="Alpha", description="First", list="A"))
    session.commit()
    mk_translation(session, "A", "name", "es", "Alfa")
    listed = data(client.get(f"{BASE}/"))[0]
    for key in ("code", "name", "description", "list", "is_active", "created_at", "updated_at"):
        assert key in listed
    assert listed["name"] == "Alpha"
    assert listed["names"] == {"en": "Alpha", "es": "Alfa"}
    assert listed["descriptions"] == {"en": "First"}
    assert data(client.get(f"{BASE}/A"))["names"] == {"en": "Alpha", "es": "Alfa"}


def test_select_carries_labels(client, session):
    _admin(session, can_edit=False)
    mk_criteria(session, "A", name="Alpha")
    mk_translation(session, "A", "name", "es", "Alfa")
    assert data(client.get(f"{BASE}/select")) == [
        {"value": "A", "label": "Alpha", "labels": {"en": "Alpha", "es": "Alfa"}}]


# ── Create ──────────────────────────────────────────────────────────────────


def test_create_stores_translations_with_the_criterion(client, session):
    _admin(session)
    resp = client.post(f"{BASE}/", json={
        "code": "N", "name": "New", "description": "D",
        "names": {"es": "Nuevo"}, "descriptions": {"es": "Desc"}})
    assert resp.status_code == 201, resp.text
    body = data(resp)
    assert body["names"] == {"en": "New", "es": "Nuevo"}
    assert body["descriptions"] == {"en": "D", "es": "Desc"}
    assert set(_rows(session, "N")) == {("name", "es"), ("description", "es")}


def test_create_with_an_invalid_translation_creates_nothing(client, session):
    _admin(session)
    resp = client.post(f"{BASE}/", json={"code": "N", "name": "New", "names": {"es": "x" * 101}})
    assert resp.status_code == 400
    session.expire_all()
    assert session.get(Criteria, "N") is None
    assert _rows(session, "N") == {}


def test_create_with_a_blank_name_is_refused(client, session):
    _admin(session)
    assert client.post(f"{BASE}/", json={"code": "N", "name": "  "}).status_code == 400


# ── Update ──────────────────────────────────────────────────────────────────


def test_update_is_a_per_language_patch(client, session):
    _admin(session)
    mk_criteria(session, "A", name="Alpha")
    mk_translation(session, "A", "description", "es", "Desc")
    body = data(client.put(f"{BASE}/A", json={"names": {"es": "Alfa"}}))
    assert body["names"] == {"en": "Alpha", "es": "Alfa"}
    assert body["descriptions"] == {"es": "Desc"}  # untouched


def test_update_with_a_blank_text_removes_the_translation(client, session):
    _admin(session)
    mk_criteria(session, "A", name="Alpha")
    mk_translation(session, "A", "name", "es", "Alfa")
    body = data(client.put(f"{BASE}/A", json={"names": {"es": "   "}}))
    assert body["names"] == {"en": "Alpha"}
    assert _rows(session, "A")[("name", "es")].is_active is False


def test_update_refuses_the_default_language(client, session):
    _admin(session)
    mk_criteria(session, "A", name="Alpha")
    resp = client.put(f"{BASE}/A", json={"name": "Changed", "names": {"en": "X"}})
    assert resp.status_code == 400
    assert "default language" in resp.json()["error"]["message"]
    session.expire_all()
    assert session.get(Criteria, "A").name == "Alpha"  # nothing written


def test_update_refuses_a_language_not_offered(client, session):
    _admin(session)
    mk_criteria(session, "A")
    assert client.put(f"{BASE}/A", json={"descriptions": {"fr": "X"}}).status_code == 400
    assert _rows(session, "A") == {}


def test_update_refuses_a_blank_default_name(client, session):
    _admin(session)
    mk_criteria(session, "A", name="Alpha")
    assert client.put(f"{BASE}/A", json={"name": ""}).status_code == 400


def test_update_without_texts_keeps_them(client, session):
    _admin(session)
    mk_criteria(session, "A", name="Alpha")
    mk_translation(session, "A", "name", "es", "Alfa")
    body = data(client.put(f"{BASE}/A", json={"description": "New desc"}))
    assert body["names"] == {"en": "Alpha", "es": "Alfa"}


# ── Delete / access ─────────────────────────────────────────────────────────


def test_delete_keeps_the_translations(client, session):
    _admin(session)
    mk_criteria(session, "A")
    mk_translation(session, "A", "name", "es", "Alfa")
    assert client.delete(f"{BASE}/A").status_code == 200
    assert _rows(session, "A")[("name", "es")].is_active is True


def test_writing_translations_needs_the_edit_privilege(client, session):
    seed_privileges(session, profile=COLLAB, options=("CRITERIAS",), can_edit=False)
    override(user(1, profile=COLLAB))
    mk_criteria(session, "A")
    assert client.put(f"{BASE}/A", json={"names": {"es": "Alfa"}}).status_code == 403
    assert _rows(session, "A") == {}
