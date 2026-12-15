import logging
from typing import Dict, List
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends
from sqlmodel import Session, select, SQLModel, Field
from sqlalchemy.exc import IntegrityError

from ..internal.models import (
    Criteria, CriteriaCreate, CriteriaMatrix, CriteriaMatrixSave, CriteriaRead, CriteriaUpdate,
)
from ..internal import criteria_matrix
from ..internal.dependencies import get_db_session
from ..internal.criteria_translations import (
    apply_criteria_texts, criteria_texts, localized,
)
from ...auth.routes import current_active_user
from ...internal.permissions import require_privilege
from ...admin.internal.models import User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/criterias", tags=["criterias"])

# Request keys that are not Criteria columns: the per-language texts, stored in
# the shared translations store (specs/011-config-translations).
_TEXT_KEYS = {"names", "descriptions"}


#Model for module select options
class CriteriaBasic(SQLModel):
    value: str
    label: str
    # The label in every language (default `en` included), specs/011.
    labels: Dict[str, str] = Field(default_factory=dict)


def _read(criteria: Criteria, texts) -> CriteriaRead:
    names, descriptions = localized(criteria, texts)
    return CriteriaRead(**criteria.model_dump(), names=names, descriptions=descriptions)


def _read_one(session: Session, criteria: Criteria) -> CriteriaRead:
    return _read(criteria, criteria_texts(session, [criteria.code]))


def _require_name(name) -> None:
    if name is None or not str(name).strip():
        raise HTTPException(status_code=400, detail="The criteria name is required")


@router.get("/select", response_model=List[CriteriaBasic])
def get_list(
    session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=False))
) -> List[CriteriaBasic]:
    """
    Returns a criterias list optimized for selects with value (code) and label (name).
    Only active criterias. `labels` carries the name in every language.
    """
    rows = session.exec(
        select(Criteria).where(Criteria.is_active == True).order_by(Criteria.name)
    ).all()
    texts = criteria_texts(session, [c.code for c in rows])
    return [
        CriteriaBasic(value=c.code, label=c.name, labels=localized(c, texts)[0])
        for c in rows
    ]


# The matrix routes are declared before `/{code}`, which would capture "matrix".
@router.get("/matrix", response_model=CriteriaMatrix)
def get_matrix(
    session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=False))
) -> CriteriaMatrix:
    """
    Every active criterion with its scale list and its name and description in
    every offered language, for the criteria administration (specs/011), plus
    the scale lists (type CRITERIA) it can choose from.
    """
    return criteria_matrix.get_matrix(session)


@router.put("/matrix", response_model=CriteriaMatrix)
def save_matrix(
    body: CriteriaMatrixSave,
    session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=True))
) -> CriteriaMatrix:
    """
    Replace the criteria in one transaction.

    - **criteria**: the FULL set of `{code, list, names, descriptions}`. New codes
      are created, criteria left out are removed (logical delete), removed ones
      that come back are reactivated. `names.en` is required; a blank text in any
      other language removes that translation.

    Any invalid entry answers 400 and nothing is written.
    """
    try:
        result = criteria_matrix.save_matrix(session, body.criteria)
    except ValueError as e:
        session.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    logger.info(f"Criteria matrix saved: {len(body.criteria)} criteria")
    return result


@router.get("/", response_model=List[CriteriaRead])
def get_all(
    skip: int = 0, limit: int = 100, session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=False))
) -> List[CriteriaRead]:
    """
    List all criterias with pagination (*Only active criterias).

    - **skip**: Number of records to skip (default: 0)
    - **limit**: Maximum number of records to return (default: 100)

    `names`/`descriptions` carry the texts in every language (default included).
    """
    criterias = session.exec(select(Criteria).where(Criteria.is_active == True)
                            .offset(skip).limit(limit)
                            .order_by(Criteria.name)).all()
    texts = criteria_texts(session, [c.code for c in criterias])
    return [_read(c, texts) for c in criterias]


@router.get("/{code}", response_model=CriteriaRead)
def get(
    code: str, session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=False))
) -> CriteriaRead:
    """
    Get a criteria by its code.

    - **code**: Unique criteria code
    """
    criteria = session.get(Criteria, code)
    if not criteria:
        raise HTTPException(status_code=404, detail="Criteria not found")
    elif not criteria.is_active:
        raise HTTPException(status_code=400, detail=f"Criteria with code '{code}' is inactive")
    return _read_one(session, criteria)


@router.post("/", response_model=CriteriaRead, status_code=201)
def create(
    criteria: CriteriaCreate, session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=True))
) -> CriteriaRead:
    """
    Create a new criteria.

    - **code**: Unique criteria code (required)
    - **name**: Criteria name (required)
    - **list**: Criteria list (required)
    - **description**: Optional description
    - **is_active**: Active/inactive status (default: True)
    - **names** / **descriptions**: Optional texts in other languages (lang → text)

    The criterion and its translations are saved together; any invalid
    translation answers 400 and nothing is created.
    """
    _require_name(criteria.name)
    # Validate that the code does not exist
    existing = session.get(Criteria, criteria.code)
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Criteria with code '{criteria.code}' already exists"
        )

    # If list is empty, "null" or "none", convert to None
    if criteria.list is not None and criteria.list in ["", "null", "none"]:
        criteria.list = None

    try:
        db = Criteria.model_validate(criteria.model_dump(exclude=_TEXT_KEYS))
        session.add(db)
        session.flush()
        apply_criteria_texts(session, db.code, criteria.names, criteria.descriptions)
        session.commit()
        session.refresh(db)
        logger.info(f"Criteria created: {criteria.code}")
        return _read_one(session, db)
    except ValueError as e:
        session.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    except IntegrityError as e:
        session.rollback()
        logger.error(
            f"Integrity error creating criteria {criteria.code}: {e}")
        raise HTTPException(
            status_code=409,
            detail=f"Criteria with code '{criteria.code}' already exists"
        )


@router.put("/{code}", response_model=CriteriaRead)
def update(
    code: str, criteria_update: CriteriaUpdate, session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=True))
) -> CriteriaRead:
    """
    Update an existing criteria.

    - **code**: Unique criteria code to update
    - Only provided fields are updated
    - **names** / **descriptions**: per-language patch — a language left out is
      unchanged, a blank text removes that translation
    """
    criteria = session.get(Criteria, code)
    if not criteria:
        raise HTTPException(status_code=404, detail="Criteria not found")

    update_data = criteria_update.model_dump(exclude_unset=True, exclude=_TEXT_KEYS)
    if "name" in update_data:
        _require_name(update_data["name"])

    # Validate list field - if list is empty, "null" or "none", convert to None
    if "list" in update_data and update_data["list"] in ["", "null", "none"]:
        update_data["list"] = None

    for key, value in update_data.items():
        setattr(criteria, key, value)

    # Update timestamp
    criteria.updated_at = datetime.utcnow()

    session.add(criteria)
    try:
        apply_criteria_texts(session, code, criteria_update.names, criteria_update.descriptions)
    except ValueError as e:
        session.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    session.commit()
    session.refresh(criteria)
    logger.info(f"Criteria updated: {code}")
    return _read_one(session, criteria)


@router.delete("/{code}", response_model=CriteriaRead, status_code=200)
def delete(
    code: str, session: Session = Depends(get_db_session),
    _: User = Depends(require_privilege("INITS", "CRITERIAS", can_edit=True))
) -> CriteriaRead:
    """
    Delete a criteria (logical delete).

    Performs a logical delete by setting is_active=False instead of deleting the record.
    Its translations are kept, so reactivating it restores them.

    - **code**: Unique criteria code to delete
    """
    criteria = session.get(Criteria, code)
    if not criteria:
        raise HTTPException(status_code=404, detail="Criteria not found")

    # Check if already inactive
    if not criteria.is_active:
        raise HTTPException(
            status_code=400,
            detail=f"Criteria with code '{code}' is already inactive"
        )

    # Logical delete: update is_active to False
    criteria.is_active = False
    criteria.updated_at = datetime.utcnow()

    session.add(criteria)
    session.commit()
    session.refresh(criteria)
    logger.info(
        f"Criteria deactivated (logical delete): {code}")
    return _read_one(session, criteria)
