"""Diagnosis criteria on the shared translations store (specs/011).

Registers ``CRITERIA`` (name, description) and gives the criteria routes and
the diagnosis reads their per-language texts. ``criterias.name`` and
``criterias.description`` stay the English default and the fallback.
"""
from typing import Dict, Iterable, Optional, Tuple

from sqlmodel import Session

from ...internal.translations import (
    TextsByField, apply_texts, register_entity, texts_for, with_defaults,
)
from .models import Criteria

ENTITY = "CRITERIA"

register_entity(
    ENTITY, Criteria,
    fields={"name": 100, "description": 500},
    defaults={"name": "name", "description": "description"},
)


def criteria_texts(session: Session, codes: Iterable[str]) -> Dict[str, TextsByField]:
    """Every active translation of these criteria, in one query."""
    return texts_for(session, ENTITY, codes)


def localized(criteria: Criteria, texts: Optional[Dict[str, TextsByField]]) -> Tuple[Dict[str, str], Dict[str, str]]:
    """(names, descriptions) of one criterion in every language, default included."""
    by_field = with_defaults(ENTITY, criteria, (texts or {}).get(criteria.code))
    return by_field["name"], by_field["description"]


def apply_criteria_texts(session: Session, code: str,
                         names: Optional[Dict[str, Optional[str]]],
                         descriptions: Optional[Dict[str, Optional[str]]]) -> None:
    """Set or clear a criterion's translations; no-op when both are None.
    Raises ValueError (nothing written) on any invalid entry. Never commits."""
    texts = {}
    if names is not None:
        texts["name"] = names
    if descriptions is not None:
        texts["description"] = descriptions
    if texts:
        apply_texts(session, ENTITY, code, texts)
