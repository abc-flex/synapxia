"""Criteria matrix: GET/PUT /api/criterias/matrix (specs/011-config-translations,
the list-values-style administration of criterion names and descriptions)."""
from sqlmodel import select

from app.admin.internal.models import List as ListModel
from app.internal.translations import Translation
from app.inits.internal.models import Criteria
from tests.inits_helpers import COLLAB, data, mk_criteria, mk_translation, override, seed_privileges, user

URL = "/api/criterias/matrix"


def _admin(session, can_edit=True):
    seed_privileges(session, options=("CRITERIAS",), can_edit=can_edit)
    override(user(1))


def _scale(session, code, type_="CRITERIA"):
    session.add(ListModel(code=code, name=f"{code} scale", type=type_, module="INITS"))
    session.commit()


def _entry(code, en="Name", es=None, list_=None, desc_en=None, desc_es=None):
    names = {"en": en}
    if es is not None:
        names["es"] = es
    descriptions = {}
    if desc_en is not None:
        descriptions["en"] = desc_en
    if desc_es is not None:
        descriptions["es"] = desc_es
    return {"code": code, "list": list_, "names": names, "descriptions": descriptions}


def _put(client, *entries):
    return client.put(URL, json={"criteria": list(entries)})


def _translations(session, code):
    session.expire_all()
    return {(t.field, t.lang): t for t in session.exec(
        select(Translation).where(Translation.entity_key == code)).all()}


def test_get_returns_languages_lists_and_every_text(client, session):
    _admin(session, can_edit=False)
    _scale(session, "SCALE_A")
    _scale(session, "OTHER", type_="LIST_OF_VALUES")
    session.add(Criteria(code="A", name="Alpha", description="First", list="SCALE_A"))
    session.commit()
    mk_criteria(session, "OLD", active=False)
    mk_translation(session, "A", "name", "es", "Alfa")
    body = data(client.get(URL))
    assert body["default_lang"] == "en"
    assert body["languages"] == ["en", "es"]
    assert body["lists"] == [{"value": "SCALE_A", "label": "SCALE_A scale"}]
    assert body["criteria"] == [{
        "code": "A", "list": "SCALE_A",
        "names": {"en": "Alpha", "es": "Alfa"}, "descriptions": {"en": "First"}}]


def test_matrix_is_not_captured_by_the_code_route(client, session):
    _admin(session, can_edit=False)
    assert "criteria" in data(client.get(URL))


def test_put_creates_updates_and_translates(client, session):
    _admin(session)
    _scale(session, "SCALE_A")
    mk_criteria(session, "A", name="Alpha")
    body = data(_put(client,
                     _entry("A", en="Alpha 2", es="Alfa", desc_en="D", desc_es="Descripción"),
                     _entry("B", en="Beta", list_="SCALE_A")))
    rows = {c["code"]: c for c in body["criteria"]}
    assert rows["A"]["names"] == {"en": "Alpha 2", "es": "Alfa"}
    assert rows["A"]["descriptions"] == {"en": "D", "es": "Descripción"}
    assert rows["B"] == {"code": "B", "list": "SCALE_A", "names": {"en": "Beta"}, "descriptions": {}}
    session.expire_all()
    assert session.get(Criteria, "A").name == "Alpha 2"


def test_a_criterion_left_out_is_deactivated_and_keeps_its_texts(client, session):
    _admin(session)
    mk_criteria(session, "A")
    mk_criteria(session, "B")
    mk_translation(session, "B", "name", "es", "Be")
    body = data(_put(client, _entry("A")))
    assert [c["code"] for c in body["criteria"]] == ["A"]
    session.expire_all()
    assert session.get(Criteria, "B").is_active is False
    assert _translations(session, "B")[("name", "es")].is_active is True


def test_a_removed_criterion_comes_back(client, session):
    _admin(session)
    mk_criteria(session, "A", active=False)
    data(_put(client, _entry("A", en="Back")))
    session.expire_all()
    row = session.get(Criteria, "A")
    assert row.is_active is True and row.name == "Back"


def test_a_blank_translation_is_cleared(client, session):
    _admin(session)
    mk_criteria(session, "A")
    mk_translation(session, "A", "name", "es", "Alfa")
    body = data(_put(client, _entry("A", es="  ")))
    assert body["criteria"][0]["names"] == {"en": "Name"}
    assert _translations(session, "A")[("name", "es")].is_active is False


def test_a_blank_default_description_clears_it(client, session):
    _admin(session)
    session.add(Criteria(code="A", name="A", description="Old", list="A"))
    session.commit()
    data(_put(client, _entry("A", en="A", list_=None, desc_en="")))
    session.expire_all()
    assert session.get(Criteria, "A").description is None


def _refused(client, session, *entries, message):
    resp = _put(client, *entries)
    assert resp.status_code == 400, resp.text
    assert message in resp.json()["error"]["message"]


def test_invalid_sets_are_refused_and_nothing_is_written(client, session):
    _admin(session)
    mk_criteria(session, "A", name="Alpha")
    _refused(client, session, _entry("A", en="Changed"), _entry("B", en=""),
             message="needs a name in the default language")
    _refused(client, session, _entry("A"), _entry("A"), message="more than once")
    _refused(client, session, _entry(""), message="needs a code")
    _refused(client, session, _entry("A", list_="NOPE"), message="not a scale list")
    _refused(client, session, {"code": "A", "names": {"en": "A", "fr": "x"}}, message="not offered")
    _refused(client, session, _entry("A", es="x" * 101), message="longer than 100")
    _refused(client, session, _entry("A", desc_es="x" * 501), message="longer than 500")
    session.expire_all()
    assert session.get(Criteria, "A").name == "Alpha"
    assert session.get(Criteria, "B") is None
    assert _translations(session, "A") == {}


def test_saving_needs_the_edit_privilege(client, session):
    seed_privileges(session, profile=COLLAB, options=("CRITERIAS",), can_edit=False)
    override(user(1, profile=COLLAB))
    mk_criteria(session, "A")
    assert client.get(URL).status_code == 200
    assert _put(client, _entry("A", es="Alfa")).status_code == 403
    assert _translations(session, "A") == {}


def test_reading_needs_the_criteria_privilege(client, session):
    override(user(1, profile=COLLAB))
    assert client.get(URL).status_code == 403
