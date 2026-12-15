# Research: Configuration Translations (011)

Decisions taken while planning. Each closes an open point of the spec or picks between two ways the repo already does things.

## R1 — One table, `translations`, in the admin band

- **Decision**: One table `translations (entity, entity_key, field, lang, value, is_active, created_at, updated_at)`, PK `(entity, entity_key, field, lang)`, created in `db/sql/11-admin-ddl.sql` next to `lists`/`list_items`.
- **Rationale**: It is shared by every domain, the same as lists. Band 11 already holds the platform-wide reference tables. The column is `entity_key` (not `key`) and `value` (not `text`) so that neither collides with SQL keywords or type names in SQLModel/SQLAlchemy queries.
- **Alternatives**: one `*_translations` table per entity (rejected with the user: about 8 entities would mean 8 copies of the same plumbing, against Constitution I); a JSONB column per entity (rejected: does not fit the repo's one-row-per-language model and is harder to validate); a table in band 51 (rejected: criteria are only the first adopter).

## R2 — No real foreign key; a registry validates keys

- **Decision**: `api/app/internal/translations.py` holds a registry: `register_entity(entity, model, key_column, fields={field: max_len})`. The owning domain registers its entity (`inits/internal/criteria_translations.py` registers `CRITERIA` with `name: 100`, `description: 500`). Every write checks entity, field, language, length and that a row with that key exists in the registered model.
- **Rationale**: A polymorphic table cannot have a foreign key to several tables. `api/app/internal` must not import domain modules, so domains register themselves instead of internal knowing them.
- **Alternatives**: a trigger per entity table (rejected: logic in the DB that the rest of the repo does not use); no check (rejected: spec FR-003).

## R3 — Offered languages and the default language

- **Decision**: `DEFAULT_LANG = "en"` and `OFFERED_LANGS = ("en", "es")` in `api/app/internal/translations.py`, the backend's single definition. The UI's single definition stays `ui/src/data/languages.json` (already read by the header switcher, the account menu and `ListValueMatrix`). The store keeps rows only for non-default languages; the default text lives in the entity's own columns.
- **Rationale**: The two surfaces are separate deployables and already have one definition each; adding an endpoint only to share a two-item list is not worth it. Both definitions are named in each other's comments; adding a language means editing both, plus the dictionaries (already true today).
- **Alternatives**: a `GET /api/translations/languages` endpoint (rejected for now: one more contract for a constant); storing English rows too (rejected: two sources for the same text that can disagree).

## R4 — Logical delete for a cleared translation

- **Decision**: A blank or whitespace-only value sets `is_active = FALSE` on the row; writing it again reactivates the same row. Reads only use active rows.
- **Rationale**: Follows the repo-wide logical-delete convention (`db/CLAUDE.md`), and matches `list_value_matrix.save_matrix` (a blank label deactivates).

## R5 — Contract: additive per-language dicts, symmetric on read and write

- **Decision**:
  - Reads add `names: {lang: text}` and `descriptions: {lang: text}`, **including the default language** (taken from the columns), so the UI calls `labelIn(names, currentLang(), name)` with no special case. Added to `GET /api/criterias/`, `GET /api/criterias/{code}`, the create/update/delete responses, every `DiagnosticRow` (`/api/initiatives/{id}/diagnostics` and `/api/initiatives/diagnosis-form`). `GET /api/criterias/select` adds `labels: {lang: text}`.
  - Writes (`POST`/`PUT /api/criterias/`) accept optional `names` and `descriptions` dicts **for non-default languages only**; a default-language entry is a 400 ("use name/description"). On update, a language left out is untouched; a language present is set, or removed when blank (per-language patch).
  - `name`/`description` keep their meaning: the default text. They are **not** localized by the `lang` query parameter.
- **Rationale**: Constitution II (no key changes). The shape mirrors the `labels` dicts already on list values and diagnosis answers. Rejecting the default language on write avoids two inputs for the same text.
- **Alternatives**: localizing `name` by `lang` (rejected: changes the meaning of an existing key and breaks the language switch without refetch); a nested `translations: {es: {name, description}}` (rejected: different shape on read and write).

## R6 — No generic translations HTTP endpoint in this delivery

- **Decision**: Translations are written only through the owning entity's routes (criteria). The store is exercised directly by unit tests (spec Story 3).
- **Rationale**: A generic endpoint would need its own permission rule per entity; tying the write to the entity's route reuses that entity's existing privilege (`INITS/CRITERIAS` edit), as the spec assumes. Later entities follow the same recipe.

## R7 — Reads in a bounded number of queries

- **Decision**: `texts_for(session, entity, keys)` loads every active translation of the given keys in **one** query and returns `{key: {field: {lang: text}}}`. The criteria list and the two diagnosis reads call it once (diagnostics read: 3 → 4 queries; form: 2 → 3).
- **Rationale**: Constitution V (no N+1). A statement-counter test pins it, as in SpecKit 010.

## R8 — Writes in the entity's transaction

- **Decision**: `apply_texts(session, entity, key, {field: {lang: text}})` validates everything first, then adds/updates rows without committing. The criteria route commits once, after the criterion's own changes, so a refused translation (400) leaves nothing written (spec Story 2 scenario 4, FR-016).
- **Rationale**: Same rule as the other write helpers ("helpers never commit; routes do", SpecKit 009).

## R9 — Administration UI: a criteria matrix, like the list-values matrix (revised 2026-12-14)

- **Decision**: `/inits/criterias` is one editable table, `CriteriaMatrix.svelte`, with the layout of `ListValueMatrix.svelte` (`/admin/list_items`): one block per criterion and one row per language (language chip + name + description), the code and the scale list on the block's first row, a language filter, a "missing a translation" count, search, *New criterion*, a trash button per criterion, a sticky save bar and the shared "Discard changes?" dialog. It reads and saves through `GET`/`PUT /api/criterias/matrix` (`inits/internal/criteria_matrix.py`): the save is the FULL set in one transaction (new criteria created, left-out ones deactivated, returning ones reactivated, every non-default language set or cleared). The English name is required. The DataTable/`CrudModal` page was replaced; the single-row criteria routes remain (Constitution II).
- **Rationale**: The user's review of the first implementation: per-language fields labeled "Name (Spanish)" / "Description (Spanish)" in the dialog were not wanted; the texts must be entered the way list values are, with a row per language. It also matches the other admin matrices (privileges, list values, specifications), and a new language appears as a new row with no new i18n keys.
- **Superseded first approach**: `CrudModal` with `name__es` / `description__es` fields and keys `criteria_modal.name_es` / `description_es`, plus `labelsKey` on `title` columns in `DataTableCellValue`; all removed.
- **Alternatives**: keeping the dialog with a per-language block inside it (offered to the user and not chosen: it needs a new `CrudModal` field type and keeps the one-criterion-at-a-time flow).

## R10 — UI rendering: `DiagnosisTable` only

- **Decision**: The five diagnosis screens (Propose, Diagnose, Modify, Explore detail, Initiative Management detail) all render criteria through `DiagnosisTable.svelte`, which already has a `langTick`. It reads `labelIn(row.names, currentLang(), row.name)` and the same for descriptions, inside the `langTick` dependency. No other component prints a criterion's name (checked: `propose.astro`, `InitiativeDiagnose`, `InitiativeModify`, `InitiativeDetailView`, `InitiativeDetailTabs` pass rows to `DiagnosisTable`).
- **Rationale**: One change covers FR-013 for five screens; answers live in `creator`/`reviewer` state keyed by code, so a relabel never touches them (FR-014).

## R11 — Provisioned databases

- **Decision**: Edit `11-admin-ddl.sql` and `52-inits-insert.sql` in place for fresh volumes, plus `specs/011-config-translations/provisioned-db.sql` (`CREATE TABLE IF NOT EXISTS` + `INSERT … ON CONFLICT DO NOTHING`) for local and Neon databases that already exist.
- **Rationale**: Same approach as SpecKit 006/008. Purely additive.

## Spanish seed texts

| Code | name (es) | description (es) |
|---|---|---|
| CLARITY_MATURITY | Claridad y madurez de la necesidad | Nivel de definición de la necesidad |
| SUPPORT_OBJECTIVE | Objetivo del apoyo | Tipo de apoyo requerido |
| COMPLEXITY | Complejidad técnica y funcional | Nivel de complejidad de la solución |
| DATA_INTEGRATIONS | Datos e integraciones | Uso de datos e integraciones |
| RISK_IMPACT | Riesgo e impacto operativo | Nivel de riesgo operativo |
| SUSTAINABILITY | Sostenibilidad y nivel de adopción esperado | Nivel de uso y adopción |
