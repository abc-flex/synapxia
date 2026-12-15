"""Criterion names and descriptions in every language on the diagnosis reads
(specs/011-config-translations, User Story 1)."""
from sqlalchemy import event

from tests.inits_helpers import (
    COLLAB, data, mk_criteria, mk_diag, mk_init, mk_list, mk_perm, mk_translation,
    override, seed_criteria_with_scale, seed_privileges, user,
)
from app.inits.internal.models import Criteria

FORM = "/api/initiatives/diagnosis-form"


def _diagnostics(client, init_id, **params):
    return data(client.get(f"/api/initiatives/{init_id}/diagnostics", params=params))


def _init_with_criteria(session, codes=("A", "B")):
    seed_privileges(session, can_edit=False)
    init = mk_init(session)
    mk_perm(session, init.id, "USER", "1", access_level="VIEW")
    for code in codes:
        session.add(Criteria(code=code, name=f"{code} name", description=f"{code} desc",
                             list=code))
        mk_list(session, code, [("1", "Low"), ("2", "High")], lang="en")
    session.commit()
    return init


def test_diagnostics_rows_carry_every_language(client, session):
    init = _init_with_criteria(session)
    mk_translation(session, "A", "name", "es", "A nombre")
    mk_translation(session, "A", "description", "es", "A descripción")
    override(user(1))
    rows = {r["criteria"]: r for r in _diagnostics(client, init.id)["items"]}
    assert rows["A"]["names"] == {"en": "A name", "es": "A nombre"}
    assert rows["A"]["descriptions"] == {"en": "A desc", "es": "A descripción"}
    # No translation: only the default language.
    assert rows["B"]["names"] == {"en": "B name"}
    assert rows["B"]["descriptions"] == {"en": "B desc"}


def test_name_and_description_stay_the_default_text(client, session):
    init = _init_with_criteria(session)
    mk_translation(session, "A", "name", "es", "A nombre")
    override(user(1))
    row = {r["criteria"]: r for r in _diagnostics(client, init.id, lang="es")["items"]}["A"]
    assert row["name"] == "A name"
    assert row["description"] == "A desc"


def test_a_partial_translation_falls_back_per_field(client, session):
    init = _init_with_criteria(session, codes=("A",))
    mk_translation(session, "A", "name", "es", "A nombre")
    override(user(1))
    row = _diagnostics(client, init.id)["items"][0]
    assert row["names"]["es"] == "A nombre"
    assert "es" not in row["descriptions"]


def test_a_cleared_translation_is_not_returned(client, session):
    init = _init_with_criteria(session, codes=("A",))
    mk_translation(session, "A", "name", "es", "A nombre", active=False)
    override(user(1))
    assert _diagnostics(client, init.id)["items"][0]["names"] == {"en": "A name"}


def test_a_past_diagnosis_shows_the_current_translation(client, session):
    init = _init_with_criteria(session, codes=("A",))
    mk_diag(session, init.id, "A", creator=1)
    mk_translation(session, "A", "name", "es", "Nombre actual")
    override(user(1))
    assert _diagnostics(client, init.id)["items"][0]["names"]["es"] == "Nombre actual"


def test_diagnosis_form_items_carry_every_language(client, session):
    seed_criteria_with_scale(session, codes=("C1",), values=(1, 2))
    mk_translation(session, "C1", "name", "es", "Criterio uno")
    mk_translation(session, "C1", "description", "es", "Descripción uno")
    seed_privileges(session, profile=COLLAB, options=("EXPLORE",), can_edit=False)
    override(user(1, profile=COLLAB))
    item = data(client.get(FORM, params={"lang": "es"}))["items"][0]
    assert item["name"] == "C1"
    assert item["names"] == {"en": "C1", "es": "Criterio uno"}
    assert item["descriptions"] == {"es": "Descripción uno"}  # no default description


def _count_statements(session, call):
    statements = []
    engine = session.get_bind()
    listener = lambda *args: statements.append(args[2])  # noqa: E731
    event.listen(engine, "before_cursor_execute", listener)
    try:
        call()
    finally:
        event.remove(engine, "before_cursor_execute", listener)
    return len(statements)


def test_reads_do_not_grow_with_the_number_of_criteria(client, session):
    seed_privileges(session, can_edit=False)
    seed_privileges(session, options=("EXPLORE",), can_edit=False)
    init = mk_init(session)
    mk_perm(session, init.id, "USER", "1", access_level="VIEW")

    def add(codes):
        for code in codes:
            mk_criteria(session, code)
            mk_list(session, code, [("1", "Low")], lang="en")
            mk_translation(session, code, "name", "es", f"{code} es")
            mk_translation(session, code, "description", "es", f"{code} d")
            mk_diag(session, init.id, code, creator=1)

    override(user(1))
    add(("A", "B"))
    few_diag = _count_statements(session, lambda: client.get(f"/api/initiatives/{init.id}/diagnostics"))
    few_form = _count_statements(session, lambda: client.get(FORM))
    add(("C", "D", "E", "F"))
    many_diag = _count_statements(session, lambda: client.get(f"/api/initiatives/{init.id}/diagnostics"))
    many_form = _count_statements(session, lambda: client.get(FORM))
    assert many_diag == few_diag
    assert many_form == few_form
