"""The shared translations store (specs/011-config-translations, User Story 3)."""
import pytest
from sqlalchemy import event
from sqlmodel import select

from app.internal.translations import (
    Translation, apply_texts, get_entity, register_entity, texts_for, with_defaults,
)
from app.inits.internal import criteria_translations  # registers CRITERIA
from app.inits.internal.models import Criteria
from tests.inits_helpers import mk_criteria

ENTITY = criteria_translations.ENTITY


def _rows(session, key="A"):
    session.expire_all()
    return {(t.field, t.lang): t for t in session.exec(
        select(Translation).where(Translation.entity_key == key)).all()}


@pytest.fixture
def crit(session):
    return mk_criteria(session, "A", name="Alpha")


@pytest.mark.parametrize("entity, texts, message", [
    ("NOPE", {"name": {"es": "x"}}, "no translatable texts"),
    (ENTITY, {"code": {"es": "x"}}, "not a translatable field"),
    (ENTITY, {"name": {"fr": "x"}}, "not offered"),
    (ENTITY, {"name": {"en": "x"}}, "default language"),
    (ENTITY, {"name": {"es": "x" * 101}}, "longer than 100"),
])
def test_invalid_entries_are_refused(session, crit, entity, texts, message):
    with pytest.raises(ValueError, match=message):
        apply_texts(session, entity, "A", texts)
    assert _rows(session) == {}


def test_an_unknown_key_is_refused(session):
    with pytest.raises(ValueError, match="does not exist"):
        apply_texts(session, ENTITY, "MISSING", {"name": {"es": "x"}})


def test_a_failing_batch_writes_nothing(session, crit):
    with pytest.raises(ValueError):
        apply_texts(session, ENTITY, "A", {
            "name": {"es": "Alfa"}, "description": {"es": "x" * 501}})
    session.commit()
    assert _rows(session) == {}


def test_set_update_clear_and_reactivate_reuse_one_row(session, crit):
    apply_texts(session, ENTITY, "A", {"name": {"es": "Alfa"}})
    session.commit()
    row = _rows(session)[("name", "es")]
    assert row.value == "Alfa" and row.is_active and row.updated_at is None

    apply_texts(session, ENTITY, "A", {"name": {"es": "Alfa"}})  # same value: no-op
    session.commit()
    assert _rows(session)[("name", "es")].updated_at is None

    apply_texts(session, ENTITY, "A", {"name": {"es": "  "}})  # blank: logical delete
    session.commit()
    assert _rows(session)[("name", "es")].is_active is False
    assert texts_for(session, ENTITY, ["A"]) == {}

    apply_texts(session, ENTITY, "A", {"name": {"es": "Alfa 2"}})
    session.commit()
    rows = _rows(session)
    assert len(rows) == 1
    assert rows[("name", "es")].is_active and rows[("name", "es")].value == "Alfa 2"


def test_clearing_a_missing_translation_writes_nothing(session, crit):
    apply_texts(session, ENTITY, "A", {"name": {"es": ""}})
    session.commit()
    assert _rows(session) == {}


def test_texts_for_groups_by_key_field_language(session, crit):
    mk_criteria(session, "B")
    apply_texts(session, ENTITY, "A", {"name": {"es": "Alfa"}, "description": {"es": "D"}})
    apply_texts(session, ENTITY, "B", {"name": {"es": "Beta"}})
    session.commit()
    assert texts_for(session, ENTITY, ["A", "B"]) == {
        "A": {"name": {"es": "Alfa"}, "description": {"es": "D"}},
        "B": {"name": {"es": "Beta"}},
    }


def test_texts_for_without_keys_issues_no_query(session):
    statements = []
    engine = session.get_bind()
    listener = lambda *args: statements.append(args[2])  # noqa: E731
    event.listen(engine, "before_cursor_execute", listener)
    try:
        assert texts_for(session, ENTITY, []) == {}
    finally:
        event.remove(engine, "before_cursor_execute", listener)
    assert statements == []


def test_with_defaults_takes_the_default_from_the_record(session, crit):
    out = with_defaults(ENTITY, crit, {"name": {"es": "Alfa", "en": "ignored"}})
    assert out == {"name": {"en": "Alpha", "es": "Alfa"}, "description": {}}


def test_registering_twice_is_harmless():
    spec = get_entity(ENTITY)
    register_entity(ENTITY, Criteria, spec.fields, spec.defaults)
    assert get_entity(ENTITY).fields == {"name": 100, "description": 500}
