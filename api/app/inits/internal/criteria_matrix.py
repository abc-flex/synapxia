"""Criteria matrix: every criterion with its name and description in every
language, edited as one table (specs/011-config-translations).

Backs `/inits/criterias`, laid out like the list-values matrix: one block per
criterion, one row per language. Saving replaces the whole set in one
transaction: new criteria are created, missing ones are deactivated (logical
delete), deactivated ones that come back are reactivated, and every criterion's
translations are set or cleared. The default language (`en`) is the
criterion's own `name`/`description` columns; the others live in the shared
translations store.

Bounded configuration data (a handful of criteria), so the save validates
everything first and then writes row by row.
"""
from datetime import datetime
from typing import Dict, List as TList, Optional

from sqlmodel import Session, select

from ...admin.internal.models import List as ListModel
from ...internal.translations import DEFAULT_LANG, OFFERED_LANGS
from .criteria_translations import (
    apply_criteria_texts, criteria_texts, localized,
)
from .models import (
    Criteria, CriteriaListOption, CriteriaMatrix, CriteriaMatrixEntry,
)

MAX_CODE = 50
MAX_NAME = 100
MAX_DESCRIPTION = 500
LIST_TYPE = "CRITERIA"


class InvalidCriteriaMatrix(ValueError):
    pass


def _languages() -> TList[str]:
    return [DEFAULT_LANG] + [lang for lang in OFFERED_LANGS if lang != DEFAULT_LANG]


def _scale_lists(session: Session) -> TList[ListModel]:
    return session.exec(
        select(ListModel).where(ListModel.type == LIST_TYPE, ListModel.is_active == True)  # noqa: E712
        .order_by(ListModel.name)
    ).all()


def get_matrix(session: Session) -> CriteriaMatrix:
    """Active criteria in the questionnaire's order (created_at, code). Three queries."""
    rows = session.exec(
        select(Criteria).where(Criteria.is_active == True)  # noqa: E712
        .order_by(Criteria.created_at, Criteria.code)
    ).all()
    texts = criteria_texts(session, [c.code for c in rows])
    entries = []
    for c in rows:
        names, descriptions = localized(c, texts)
        entries.append(CriteriaMatrixEntry(
            code=c.code, list=c.list, names=names, descriptions=descriptions))
    return CriteriaMatrix(
        default_lang=DEFAULT_LANG,
        languages=_languages(),
        lists=[CriteriaListOption(value=l.code, label=l.name) for l in _scale_lists(session)],
        criteria=entries,
    )


def _text(d: Optional[Dict[str, str]], lang: str) -> str:
    return ((d or {}).get(lang) or "").strip()


def _validate(session: Session, entries: TList[CriteriaMatrixEntry]) -> None:
    scale_lists = {l.code for l in _scale_lists(session)}
    seen = set()
    for e in entries:
        code = (e.code or "").strip()
        if not code:
            raise InvalidCriteriaMatrix("Every criterion needs a code")
        if len(code) > MAX_CODE:
            raise InvalidCriteriaMatrix(f"The code '{code}' is longer than {MAX_CODE} characters")
        if code in seen:
            raise InvalidCriteriaMatrix(f"Criterion '{code}' is listed more than once")
        seen.add(code)
        if not _text(e.names, DEFAULT_LANG):
            raise InvalidCriteriaMatrix(
                f"Criterion '{code}' needs a name in the default language ({DEFAULT_LANG})")
        lst = (e.list or "").strip()
        if lst and lst not in scale_lists:
            raise InvalidCriteriaMatrix(f"'{lst}' is not a scale list (type {LIST_TYPE})")
        for field, texts, limit in (("name", e.names, MAX_NAME), ("description", e.descriptions, MAX_DESCRIPTION)):
            for lang in (texts or {}):
                if lang not in OFFERED_LANGS:
                    raise InvalidCriteriaMatrix(f"Language '{lang}' is not offered")
                if len(_text(texts, lang)) > limit:
                    raise InvalidCriteriaMatrix(
                        f"The '{lang}' {field} of '{code}' is longer than {limit} characters")


def save_matrix(session: Session, entries: TList[CriteriaMatrixEntry]) -> CriteriaMatrix:
    """Replace the active criteria and their texts. Commits; raises
    InvalidCriteriaMatrix (nothing written) on any invalid entry."""
    _validate(session, entries)
    existing = {c.code: c for c in session.exec(select(Criteria)).all()}
    wanted = {e.code.strip() for e in entries}
    now = datetime.utcnow()

    for code, row in existing.items():
        if row.is_active and code not in wanted:
            row.is_active = False
            row.updated_at = now
            session.add(row)

    others = [lang for lang in OFFERED_LANGS if lang != DEFAULT_LANG]
    for e in entries:
        code = e.code.strip()
        name = _text(e.names, DEFAULT_LANG)
        description = _text(e.descriptions, DEFAULT_LANG) or None
        lst = (e.list or "").strip() or None
        row = existing.get(code)
        if row is None:
            session.add(Criteria(code=code, name=name, description=description, list=lst))
            session.flush()
        elif (row.name, row.description, row.list, row.is_active) != (name, description, lst, True):
            row.name, row.description, row.list, row.is_active = name, description, lst, True
            row.updated_at = now
            session.add(row)
        # Full set: every non-default language is set or cleared.
        apply_criteria_texts(
            session, code,
            {lang: _text(e.names, lang) for lang in others},
            {lang: _text(e.descriptions, lang) for lang in others},
        )

    session.commit()
    return get_matrix(session)
