# Contract changes: Configuration Translations (011)

All changes are **additive**. No key is removed or renamed; `name` and `description` keep meaning "the default-language (English) text". Responses are still wrapped in the `{data, error, meta}` envelope.

## `GET /api/criterias/` · `GET /api/criterias/{code}` · `POST` / `PUT` / `DELETE` responses

Gate unchanged (`INITS/CRITERIAS`, read for GET, edit for writes).

```jsonc
{
  "code": "COMPLEXITY",
  "name": "Technical and functional complexity",          // unchanged
  "description": "Level of solution complexity",          // unchanged
  "list": "COMPLEXITY",
  "is_active": true,
  "created_at": "...", "updated_at": null,
  "names":        { "en": "Technical and functional complexity", "es": "Complejidad técnica y funcional" },  // NEW
  "descriptions": { "en": "Level of solution complexity", "es": "Nivel de complejidad de la solución" }       // NEW
}
```

- `names` / `descriptions` always include the default language when the column has a value; other languages only when an active translation exists.
- The list keeps `skip`/`limit` and its order (by default `name`).

## `GET /api/criterias/select`

```jsonc
[{ "value": "COMPLEXITY", "label": "Technical and functional complexity",
   "labels": { "en": "Technical and functional complexity", "es": "Complejidad técnica y funcional" } }]  // labels NEW
```

## `POST /api/criterias/` and `PUT /api/criterias/{code}` — request

```jsonc
{
  "name": "Technical and functional complexity",   // as today (required on POST)
  "description": "...",                            // as today
  "names":        { "es": "Complejidad técnica y funcional" },   // NEW, optional
  "descriptions": { "es": "" }                                   // NEW, optional; blank removes the Spanish description
}
```

Rules:

- Only non-default offered languages are accepted in `names`/`descriptions`.
- **PUT** is a per-language patch: a dict left out, or a language left out of a dict, is untouched.
- **POST** stores the criterion and its translations in one transaction.

Errors (nothing is written in any of them):

| Case | Status |
|---|---|
| `en` (default) in `names`/`descriptions` | 400 `Use name/description for the default language (en)` |
| Language not offered (e.g. `fr`) | 400 |
| Text longer than 100 (name) / 500 (description) | 400 |
| Duplicate code on POST | 409 (unchanged) |
| Unknown code on PUT | 404 (unchanged) |
| No edit privilege | 403 (unchanged) |

## `GET /api/initiatives/{id}/diagnostics` · `GET /api/initiatives/diagnosis-form`

Gate and `lang` parameter unchanged. Every item (`DiagnosticRow`) adds:

```jsonc
{ "criteria": "COMPLEXITY", "name": "Technical and functional complexity", "description": "...",
  "names": { "en": "...", "es": "..." },          // NEW
  "descriptions": { "en": "...", "es": "..." },   // NEW
  "...": "every existing key unchanged" }
```

`name`/`description` are **not** localized by `lang` (it still only affects answer and scale labels).

## Internal (not HTTP): `api/app/internal/translations.py`

```python
DEFAULT_LANG: str                      # "en"
OFFERED_LANGS: tuple[str, ...]         # ("en", "es")

register_entity(entity: str, model, key_column, fields: dict[str, int], defaults: dict[str, str]) -> None
texts_for(session, entity: str, keys: Iterable[str]) -> dict[key, dict[field, dict[lang, str]]]   # one query, active rows only
with_defaults(entity: str, record, texts: dict[field, dict[lang, str]]) -> dict[field, dict[lang, str]]  # adds the default language from the record's columns
apply_texts(session, entity: str, key: str, texts: dict[field, dict[lang, str | None]]) -> None  # validates all, then writes; never commits; ValueError on any rule
```

## `GET /api/criterias/matrix` · `PUT /api/criterias/matrix` (new, revised R9)

Backs the criteria administration (`/inits/criterias`). Gate: `INITS/CRITERIAS` (read for GET, edit for PUT). Declared before `/{code}`.

```jsonc
// GET response (PUT returns the same shape after saving)
{
  "default_lang": "en",
  "languages": ["en", "es"],                                   // default first
  "lists": [{ "value": "COMPLEXITY", "label": "Technical and functional complexity" }],  // active lists of type CRITERIA
  "criteria": [                                                // active criteria, ordered by created_at, code
    { "code": "COMPLEXITY", "list": "COMPLEXITY",
      "names": { "en": "Technical and functional complexity", "es": "Complejidad técnica y funcional" },
      "descriptions": { "en": "Level of solution complexity", "es": "Nivel de complejidad de la solución" } }
  ]
}

// PUT request: the FULL set
{ "criteria": [ { "code": "...", "list": "..." | null, "names": { "en": "...", "es": "..." }, "descriptions": { ... } } ] }
```

Save rules (one transaction):

- A new code creates the criterion; a code left out deactivates it (its translations are kept); an inactive code that comes back is reactivated.
- `names.en` → `criterias.name` (required); `descriptions.en` → `criterias.description` (blank → null).
- Every other offered language is set from the payload or cleared when missing/blank.

| Case | Status (nothing written) |
|---|---|
| Blank or duplicate code, code over 50 characters | 400 |
| Missing `names.en` | 400 |
| `list` that is not an active list of type CRITERIA | 400 |
| Language not offered | 400 |
| Name over 100 / description over 500 characters | 400 |
| No edit privilege | 403 |
