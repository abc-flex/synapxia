"""Diagnosis Questions read model (Initiative Management).

One row per diagnosis criterion — every active criterion, plus any inactive
criterion the initiative already has an answer for (so a deactivated question
never silently rewrites a past diagnosis) — with the proposer's and reviewer's
answers resolved to labels of that criterion's own scale (``criterias.list`` →
``list_items``) in the requested language, falling back to English and then to
the raw value. Three queries regardless of criterion count (no N+1), plus one for the criteria's
translated names and descriptions (specs/011).
"""
from typing import Dict, Optional, Tuple

from sqlalchemy import or_
from sqlmodel import Session, select

from .models import (
    Criteria, Diagnostic, DiagnosisForm, DiagnosticRow, DiagnosticsResponse, Initiative,
    ScaleOption,
)
from ...admin.internal.models import ListItem
from .criteria_translations import criteria_texts, localized

DEFAULT_LANG = "en"


def get_diagnostics(session: Session, initiative: Initiative, lang: str) -> DiagnosticsResponse:
    diags: Dict[str, Diagnostic] = {
        d.criteria: d
        for d in session.exec(
            select(Diagnostic).where(
                Diagnostic.init == initiative.id,
                Diagnostic.is_active == True,  # noqa: E712
            )
        ).all()
    }

    criteria_rows = session.exec(
        select(Criteria).where(or_(
            Criteria.is_active == True,  # noqa: E712
            Criteria.code.in_(list(diags) or [""]),
        )).order_by(Criteria.created_at, Criteria.code)
    ).all()

    texts = criteria_texts(session, [c.code for c in criteria_rows])
    lists = {c.list for c in criteria_rows if c.list}
    # Every language, so each answer also carries all of its labels.
    by_value: Dict[Tuple[str, str], Dict[str, str]] = {}
    if lists:
        for item in session.exec(
            select(ListItem).where(ListItem.list.in_(list(lists)))
        ).all():
            if item.label:
                by_value.setdefault((item.list, item.value), {})[item.lang] = item.label

    def labels_of(list_code: Optional[str], score: Optional[int]) -> Optional[Dict[str, str]]:
        if score is None or not list_code:
            return None
        return by_value.get((list_code, str(score))) or None

    def label(list_code: Optional[str], score: Optional[int]) -> Optional[str]:
        if score is None:
            return None
        found = labels_of(list_code, score) or {}
        return found.get(lang) or found.get(DEFAULT_LANG) or str(score)

    items = []
    for c in criteria_rows:
        d = diags.get(c.code)
        names, descriptions = localized(c, texts)
        items.append(DiagnosticRow(
            criteria=c.code,
            name=c.name,
            description=c.description,
            list=c.list,
            is_active_criteria=c.is_active,
            creator_score=d.creator_score if d else None,
            creator_label=label(c.list, d.creator_score) if d else None,
            creator_labels=labels_of(c.list, d.creator_score) if d else None,
            reviewer_score=d.reviewer_score if d else None,
            reviewer_label=label(c.list, d.reviewer_score) if d else None,
            reviewer_labels=labels_of(c.list, d.reviewer_score) if d else None,
            rationale=d.rationale if d else None,
            names=names,
            descriptions=descriptions,
        ))

    creator = [r.creator_score for r in items if r.creator_score is not None]
    reviewer = [r.reviewer_score for r in items if r.reviewer_score is not None]
    return DiagnosticsResponse(
        init=initiative.id,
        score=initiative.score,
        creator_total=sum(creator) if creator else None,
        creator_answered=len(creator),
        reviewer_total=sum(reviewer) if reviewer else None,
        reviewer_answered=len(reviewer),
        items=items,
    )


def diagnosis_form(session: Session, lang: str) -> DiagnosisForm:
    """The empty questionnaire for the Propose / Diagnose / Modify pages: every
    active criterion (no answers) plus each criterion scale's options as
    {value, label} in `lang` (fallback `en`). Three queries (the third: the
    criteria's translated names and descriptions). Backs users who hold
    INITS/EXPLORE but not INITS/CRITERIAS (specs/005-explore-initiatives)."""
    criteria_rows = session.exec(
        select(Criteria).where(Criteria.is_active == True)  # noqa: E712
        .order_by(Criteria.created_at, Criteria.code)
    ).all()
    texts = criteria_texts(session, [c.code for c in criteria_rows])
    lists = {c.list or c.code for c in criteria_rows}
    by_list: Dict[str, Dict[str, Tuple[int, str, int]]] = {}
    all_labels: Dict[Tuple[str, str], Dict[str, str]] = {}
    if lists:
        for item in session.exec(
            select(ListItem).where(ListItem.list.in_(list(lists)))
        ).all():
            try:
                value = int(item.value)
            except (TypeError, ValueError):
                continue
            all_labels.setdefault((item.list, item.value), {})[item.lang] = item.label or item.value
            if item.lang not in (lang, DEFAULT_LANG):
                continue
            slot = by_list.setdefault(item.list, {})
            # The requested language wins over the English fallback.
            if item.value not in slot or item.lang == lang:
                slot[item.value] = (value, item.label or item.value, item.sort_order or 0)
    scales = {
        code: [ScaleOption(value=v, label=lbl, labels=all_labels.get((code, str(v)), {}))
               for v, lbl, _ in sorted(opts.values(), key=lambda o: (o[2], o[0]))]
        for code, opts in by_list.items()
    }
    items = []
    for c in criteria_rows:
        names, descriptions = localized(c, texts)
        items.append(DiagnosticRow(
            criteria=c.code, name=c.name, description=c.description,
            list=c.list or c.code, is_active_criteria=True,
            names=names, descriptions=descriptions,
        ))
    return DiagnosisForm(items=items, scales=scales)
