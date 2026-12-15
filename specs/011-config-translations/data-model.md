# Data Model: Configuration Translations (011)

## New table: `translations` (`db/sql/11-admin-ddl.sql`)

| Column | Type | Rules |
|---|---|---|
| `entity` | VARCHAR(50) NOT NULL | Registered entity type, upper case (`CRITERIA`). |
| `entity_key` | VARCHAR(100) NOT NULL | The record's key (`criterias.code`). Must exist in the registered model. |
| `field` | VARCHAR(30) NOT NULL | A field registered for the entity (`name`, `description`). |
| `lang` | VARCHAR(10) NOT NULL | An offered language other than the default (`es`). |
| `value` | VARCHAR(2000) NOT NULL | Trimmed, non-empty, at most the field's registered length (name 100, description 500). |
| `is_active` | BOOLEAN NOT NULL DEFAULT TRUE | FALSE = cleared translation (logical delete). |
| `created_at` | TIMESTAMPTZ NOT NULL DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | Set on every change. |

- **PK** `(entity, entity_key, field, lang)` — one text per entity, key, field and language (FR-005).
- **No FK** (polymorphic); existence is checked by the registry (research R2).
- An index beyond the PK is not needed: reads filter by `entity` + `entity_key IN (...)`, a PK prefix.

## Registry (`api/app/internal/translations.py`, in memory)

```
TranslatableEntity
  entity:     str               # "CRITERIA"
  model:      SQLModel table    # Criteria
  key_column: column            # Criteria.code
  fields:     {field: max_len}  # {"name": 100, "description": 500}
  defaults:   {field: attr}     # where the default-language text lives: {"name": "name", "description": "description"}
```

Constants: `DEFAULT_LANG = "en"`, `OFFERED_LANGS = ("en", "es")` (mirror of `ui/src/data/languages.json`).

## Validation rules (store writes)

| Rule | Result |
|---|---|
| Entity not registered | `ValueError` → 400 |
| Field not registered for the entity | 400 |
| Language not offered | 400 |
| Language is the default (`en`) | 400 ("use name/description") |
| Key does not exist in the model | 400 (the criteria route has already answered 404 for its own code) |
| Value longer than the field's limit | 400 |
| Value blank / whitespace | Row deactivated if it exists; nothing if not |
| Value equal to the stored one | No-op (no `updated_at` bump) |

## Changes to existing models (additive only)

`api/app/inits/internal/models.py`:

- `CriteriaRead(CriteriaBase)` — `names: Dict[str, str] = {}`, `descriptions: Dict[str, str] = {}`. Becomes the `response_model` of the criteria routes that returned `Criteria`.
- `CriteriaCreate`, `CriteriaUpdate` — `names: Optional[Dict[str, str]] = None`, `descriptions: Optional[Dict[str, str]] = None`.
- `DiagnosticRow` — `names: Optional[Dict[str, str]] = None`, `descriptions: Optional[Dict[str, str]] = None`.
- `CriteriaBasic` (in `routes/criterias.py`) — `labels: Dict[str, str] = {}`.

`ui/src/types/api.ts`: the same optional fields on `Criteria`, `CriteriaCreate`, `CriteriaUpdate`, `DiagnosticRow`, `CriteriaSelectOption`.

## Lifecycle

- Criterion deactivated → translations untouched (FR-018); reactivating it shows them again.
- Criterion codes are immutable today (`CriteriaUpdate` has no `code`), so `entity_key` never needs re-pointing.

## Seed (`db/sql/52-inits-insert.sql`, after `criterias`)

Twelve rows: `('CRITERIA', <code>, 'name'|'description', 'es', <text>)` for the six criteria, texts in research.md.
