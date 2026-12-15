"""Translations of configuration texts (specs/011-config-translations).

One shared store for the texts an administrator defines and every user reads
(diagnosis criteria first; categories, features, options… later). A record's
own columns hold the default-language text and are the fallback; this table
holds the other languages, one row per (entity, key, field, language).

There is no foreign key: ``entity_key`` points at a different table per
entity. The owning domain registers its entity with ``register_entity`` (this
module never imports a domain), and every write is validated against that
registration: entity, field, language, length and that the key exists.

Adding a translatable entity:
  1. ``register_entity(...)`` in the owning domain's ``internal/``;
  2. add ``names``/``descriptions`` (every language, default included) to its
     reads with ``texts_for`` + ``with_defaults`` (one query per response);
  3. accept them on its writes and call ``apply_texts`` before the commit;
  4. render with ``labelIn(names, currentLang(), name)`` in the UI.
"""
from dataclasses import dataclass, field as dc_field
from datetime import datetime
from typing import Any, Dict, Iterable, Mapping, Optional

from sqlmodel import Field, Session, SQLModel, select

# The default language: its text lives in each record's own columns.
DEFAULT_LANG = "en"
# Languages the platform offers. Mirror of ui/src/data/languages.json (the
# header switcher): adding a language means editing both, plus the UI
# dictionaries.
OFFERED_LANGS = ("en", "es")

MAX_VALUE = 2000


class Translation(SQLModel, table=True):
    __tablename__ = "translations"
    entity: str = Field(max_length=50, primary_key=True)
    entity_key: str = Field(max_length=100, primary_key=True)
    field: str = Field(max_length=30, primary_key=True)
    lang: str = Field(max_length=10, primary_key=True)
    value: str = Field(max_length=MAX_VALUE)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


@dataclass(frozen=True)
class TranslatableEntity:
    entity: str
    model: Any                       # SQLModel table class
    fields: Dict[str, int]           # field → max length
    defaults: Dict[str, str] = dc_field(default_factory=dict)  # field → model attribute with the default text


_REGISTRY: Dict[str, TranslatableEntity] = {}


def register_entity(entity: str, model: Any, fields: Mapping[str, int],
                    defaults: Optional[Mapping[str, str]] = None) -> TranslatableEntity:
    """Declare a translatable entity. Idempotent: registering it again
    replaces the declaration (module reloads in tests)."""
    spec = TranslatableEntity(
        entity=entity, model=model, fields=dict(fields),
        defaults=dict(defaults or {f: f for f in fields}),
    )
    _REGISTRY[entity] = spec
    return spec


def get_entity(entity: str) -> TranslatableEntity:
    spec = _REGISTRY.get(entity)
    if spec is None:
        raise ValueError(f"'{entity}' has no translatable texts")
    return spec


TextsByField = Dict[str, Dict[str, str]]  # field → lang → text


def texts_for(session: Session, entity: str, keys: Iterable[Any]) -> Dict[str, TextsByField]:
    """Every active translation of ``keys``, as key → field → lang → text.
    One query; none when ``keys`` is empty."""
    wanted = sorted({str(k) for k in keys})
    if not wanted:
        return {}
    out: Dict[str, TextsByField] = {}
    for row in session.exec(
        select(Translation).where(
            Translation.entity == entity,
            Translation.entity_key.in_(wanted),
            Translation.is_active == True,  # noqa: E712
        )
    ).all():
        out.setdefault(row.entity_key, {}).setdefault(row.field, {})[row.lang] = row.value
    return out


def with_defaults(entity: str, record: Any, texts: Optional[TextsByField]) -> TextsByField:
    """Each registered field's texts in every language: the default language
    from the record's own column (when non-empty), the rest from ``texts``. A
    stored row never overrides the default language."""
    spec = get_entity(entity)
    texts = texts or {}
    out: TextsByField = {}
    for f in spec.fields:
        langs: Dict[str, str] = {}
        default = getattr(record, spec.defaults.get(f, f), None)
        if default:
            langs[DEFAULT_LANG] = default
        for lang, text in (texts.get(f) or {}).items():
            if lang != DEFAULT_LANG and text:
                langs[lang] = text
        out[f] = langs
    return out


def apply_texts(session: Session, entity: str, key: Any,
                texts: Mapping[str, Mapping[str, Optional[str]]]) -> None:
    """Set or clear translations of one record. ``texts`` is field → lang →
    text; a blank text clears that translation (logical delete), a language
    left out is untouched. Everything is validated before anything is written,
    so a ``ValueError`` leaves the session unchanged. Never commits."""
    spec = get_entity(entity)
    key = str(key)
    planned: Dict[tuple, Optional[str]] = {}
    for f, by_lang in (texts or {}).items():
        if f not in spec.fields:
            raise ValueError(f"'{f}' is not a translatable field of {entity}")
        for lang, text in (by_lang or {}).items():
            if lang == DEFAULT_LANG:
                fields = "/".join(spec.defaults.get(x, x) for x in spec.fields)
                raise ValueError(f"Use {fields} for the default language ({DEFAULT_LANG})")
            if lang not in OFFERED_LANGS:
                raise ValueError(f"Language '{lang}' is not offered")
            value = (text or "").strip()
            limit = min(spec.fields[f], MAX_VALUE)
            if len(value) > limit:
                raise ValueError(
                    f"The '{lang}' {f} is longer than {limit} characters")
            planned[(f, lang)] = value or None
    if not planned:
        return
    if session.get(spec.model, key) is None:
        raise ValueError(f"{entity} '{key}' does not exist")

    existing = {
        (r.field, r.lang): r
        for r in session.exec(
            select(Translation).where(
                Translation.entity == entity, Translation.entity_key == key)
        ).all()
    }
    now = datetime.utcnow()
    for (f, lang), value in planned.items():
        row = existing.get((f, lang))
        if value is None:
            if row is not None and row.is_active:
                row.is_active = False
                row.updated_at = now
                session.add(row)
            continue
        if row is None:
            session.add(Translation(entity=entity, entity_key=key, field=f, lang=lang, value=value))
        elif row.value != value or not row.is_active:
            row.value = value
            row.is_active = True
            row.updated_at = now
            session.add(row)
