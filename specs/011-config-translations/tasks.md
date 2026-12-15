# Tasks: Configuration Translations (starting with Diagnosis Criteria)

**Input**: Design documents from `specs/011-config-translations/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/criteria-api.md](contracts/criteria-api.md), [quickstart.md](quickstart.md)

**Tests**: Included. Constitution III requires automated tests for contract and migration changes; this feature changes both. UI parts are verified manually (quickstart §3).

**Organization**: Tasks are grouped by user story so each story can be implemented and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 = see criteria in my language (P1), US2 = maintain translations (P2), US3 = store ready for next entities (P3)

---

## Phase 1: Setup (schema and seed)

**Purpose**: The table and the Spanish texts, for fresh volumes and for provisioned databases.

- [X] T001 Add `CREATE TABLE translations (entity VARCHAR(50) NOT NULL, entity_key VARCHAR(100) NOT NULL, field VARCHAR(30) NOT NULL, lang VARCHAR(10) NOT NULL, value VARCHAR(2000) NOT NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ, CONSTRAINT pk_translations PRIMARY KEY (entity, entity_key, field, lang))` to `db/sql/11-admin-ddl.sql`, after `list_items`, with a header comment: shared store for configuration texts in non-default languages, no FK (validated by `api/app/internal/translations.py`), default language lives in each entity's own columns.
- [X] T002 [P] Append to `db/sql/52-inits-insert.sql`, right after the `criterias` INSERT, a `translations` INSERT with the 12 Spanish rows (`'CRITERIA'`, code, `'name'`/`'description'`, `'es'`, text) using the table in research.md "Spanish seed texts".
- [X] T003 [P] Create `specs/011-config-translations/provisioned-db.sql`: `CREATE TABLE IF NOT EXISTS translations (...)` identical to T001, then the 12 rows of T002 with `ON CONFLICT (entity, entity_key, field, lang) DO NOTHING`, wrapped in `BEGIN; … COMMIT;`, with a header saying it is additive and safe to run twice.

---

## Phase 2: Foundational (shared store — blocks every story)

**Purpose**: The store every story reads or writes through.

- [X] T004 Create `api/app/internal/translations.py` with: `DEFAULT_LANG = "en"`; `OFFERED_LANGS = ("en", "es")` (comment: mirror of `ui/src/data/languages.json`, edit both); a `Translation` SQLModel table (`__tablename__ = "translations"`, composite PK `entity, entity_key, field, lang`, `value` max 2000, `is_active`, `created_at`, `updated_at`); a `TranslatableEntity` dataclass (`entity`, `model`, `key_column`, `fields: dict[str, int]` = field → max length, `defaults: dict[str, str]` = field → model attribute holding the default text); a module-level registry with `register_entity(...)` (idempotent for the same entity) and `get_entity(entity)` raising `ValueError` when unregistered.
- [X] T005 In `api/app/internal/translations.py` add `texts_for(session, entity, keys) -> dict[str, dict[str, dict[str, str]]]`: one `select(Translation)` filtered by `entity`, `entity_key IN keys`, `is_active == True`; returns `{key: {field: {lang: value}}}`; returns `{}` without querying when `keys` is empty.
- [X] T006 In `api/app/internal/translations.py` add `with_defaults(entity, record, texts) -> dict[str, dict[str, str]]`: for every registered field, start from `{DEFAULT_LANG: getattr(record, defaults[field])}` when that value is non-empty, then add the translations from `texts` (the default language is never overwritten by a stored row).
- [X] T007 In `api/app/internal/translations.py` add `apply_texts(session, entity, key, texts: dict[str, dict[str, str | None]]) -> None`. First validate everything, raising `ValueError` with a readable message on: unregistered entity, unregistered field, language not in `OFFERED_LANGS`, language equal to `DEFAULT_LANG` ("Use name/description for the default language (en)" — build it from the field names), value longer than the field's limit (after `strip()`), key not found (`session.get(model, key)` is None). Only then write: blank/None value → set `is_active = False` + `updated_at` on the existing row if active (nothing if absent); non-blank → insert, or reactivate/update the existing row only when value or `is_active` changes. Never commit (`session.add` only).
- [X] T008 Make sure the `Translation` table is created by `SQLModel.metadata.create_all` in tests: import `app.internal.translations` from `api/app/main.py` (or from the module that already imports shared models) so `api/tests/conftest.py` sees it; check with a quick `pytest -q api/tests/test_health.py`.
- [X] T009 Create `api/app/inits/internal/criteria_translations.py`: `ENTITY = "CRITERIA"`; call `register_entity(ENTITY, Criteria, Criteria.code, fields={"name": 100, "description": 500}, defaults={"name": "name", "description": "description"})` at import; helpers `criteria_texts(session, codes) -> dict` (wraps `texts_for`) and `localized(criteria, texts) -> tuple[dict, dict]` returning `(names, descriptions)` via `with_defaults`; and `apply_criteria_texts(session, code, names, descriptions)` building the `{field: {lang: text}}` dict from the two optional dicts and calling `apply_texts` (no-op when both are None).
- [X] T010 [P] Add to `api/app/inits/internal/models.py`: `CriteriaRead(CriteriaBase)` with `names: Dict[str, str] = Field(default_factory=dict)` and `descriptions: Dict[str, str] = Field(default_factory=dict)`; optional `names`/`descriptions` (`Optional[Dict[str, str]] = None`) on `CriteriaCreate` and `CriteriaUpdate`; optional `names`/`descriptions` on `DiagnosticRow`. Do not change any existing field.
- [X] T011 [P] Add the optional fields to `ui/src/types/api.ts`: `names?: Record<string, string>`, `descriptions?: Record<string, string>` on `Criteria`, `CriteriaCreate`, `CriteriaUpdate` and `DiagnosticRow`; `labels?: Record<string, string>` on `CriteriaSelectOption`.

**Checkpoint**: Store, registration and model fields exist; no route returns them yet.

---

## Phase 3: User Story 1 — See the diagnosis criteria in my language (Priority: P1) 🎯 MVP

**Goal**: Every diagnosis screen shows criterion names and descriptions in the header language, switching without reload, falling back to English.

**Independent Test**: With the seed, open a Diagnose page as `santiago.marin`, switch to Spanish and back; texts switch, chosen answers stay (quickstart §3.1–3.3).

### Tests for User Story 1

- [X] T012 [P] [US1] In `api/tests/test_inits_diagnostics.py` add new tests (do not edit the existing ones): a criterion with an `es` `Translation` row returns `names == {"en": <name>, "es": <es>}` and `descriptions` likewise; a criterion without translations returns `names == {"en": <name>}`; `name`/`description` stay the English values even with `lang=es`; a deactivated translation row is not returned. Insert `Translation` rows directly in the session (add a small `mk_translation(session, key, field, lang, value, active=True)` helper to `api/tests/inits_helpers.py`).
- [X] T013 [P] [US1] In `api/tests/test_inits_diagnosis.py` (or the file that covers `GET /api/initiatives/diagnosis-form`) add a test that each item of the form carries `names`/`descriptions` with the Spanish text, as a user with `INITS/EXPLORE` only.
- [X] T014 [P] [US1] Add a statement-counter test (same technique as `api/tests/test_proc_landscape.py`, SQLAlchemy `before_cursor_execute`) proving `get_diagnostics` and `diagnosis_form` issue the same number of statements with 2 and with 6 criteria, each with translations.

### Implementation for User Story 1

- [X] T015 [US1] In `api/app/inits/internal/diagnostics_service.py`, in `get_diagnostics` and `diagnosis_form`: after loading `criteria_rows`, call `criteria_texts(session, [c.code for c in criteria_rows])` once, and set `names`/`descriptions` on every `DiagnosticRow` from `localized(c, texts.get(c.code, {}))`. Update the module docstring's query count (3 → 4, form 2 → 3). Importing `criteria_translations` here also guarantees the registration runs.
- [X] T016 [US1] In `ui/src/components/svelte/DiagnosisTable.svelte`: add `rowName(row)` and `rowDescription(row)` that read `void langTick` and return `labelIn(row.names, currentLang(), row.name)` / `labelIn(row.descriptions, currentLang(), row.description ?? "")`; use them for the name `<span>`, the description `<p>` (keep the `{#if}` on the resolved text) and the row's `aria-label`. No change to the answer state.
- [X] T017 [US1] Grep `ui/src` for any other place that prints a criterion's `name` or `description` from a `DiagnosticRow` (e.g. a "missing answers" toast in `ui/src/pages/inits/propose.astro`, `ui/src/components/svelte/InitiativeDiagnose.svelte`, `InitiativeModify.svelte`) and switch it to `labelIn(row.names, currentLang(), row.name)`; if none exist, note it in the PR.

**Checkpoint**: Story 1 works from the seed alone (quickstart §2 last row, §3.1–3.3).

---

## Phase 4: User Story 2 — Maintain a criterion's text in every language (Priority: P2)

**Goal**: An administrator edits name and description per language on `/inits/criterias`; saves are all-or-nothing; the list follows the language switch.

**Independent Test**: As `admin`, change the Spanish name of a criterion, check it in a Spanish diagnosis; clear it, check the English fallback (quickstart §2, §3.4–3.5).

### Tests for User Story 2

- [X] T018 [P] [US2] Create `api/tests/test_inits_criteria_translations.py` covering the contract in `contracts/criteria-api.md`: `GET /api/criterias/` and `GET /api/criterias/{code}` include `names`/`descriptions` (with `en`) and every existing key; `GET /api/criterias/select` includes `labels`; `POST` with `names.es`/`descriptions.es` stores both and returns them; `PUT` with only `names.es` leaves `descriptions` untouched (per-language patch); `PUT` with a blank `es` removes it; `en` in `names` → 400 and nothing changed; `fr` → 400; 101-character `names.es` on `POST` → 400 **and the criterion is not created** (atomicity); `DELETE` keeps the translation rows; a user without `INITS/CRITERIAS` edit → 403. Use `api/tests/inits_helpers.py` (`seed_privileges`, `override`, `user`, `data`).

### Implementation for User Story 2

- [X] T019 [US2] In `api/app/inits/routes/criterias.py`: change the `response_model` of `GET /`, `GET /{code}`, `POST /`, `PUT /{code}`, `DELETE /{code}` from `Criteria` to `CriteriaRead`, returning `CriteriaRead(**criteria.model_dump(), names=…, descriptions=…)` built with `criteria_texts` (one call for the whole list page) + `localized`. Keep the existing order, `skip`/`limit`, status codes and messages.
- [X] T020 [US2] In `api/app/inits/routes/criterias.py` `create`: pop `names`/`descriptions` before `Criteria.model_validate` (exclude them from the dump), `session.add(db)`, `session.flush()`, then `apply_criteria_texts(...)`; map `ValueError` → `session.rollback()` + 400; commit once at the end. Reject an empty or whitespace `name` with 400.
- [X] T021 [US2] In `api/app/inits/routes/criterias.py` `update`: exclude `names`/`descriptions` from the `setattr` loop, apply them with `apply_criteria_texts` before the single commit, `ValueError` → rollback + 400; refuse a blank `name` when `name` is present (400).
- [X] T022 [US2] In `api/app/inits/routes/criterias.py` `GET /select`: add `labels` to `CriteriaBasic` and fill it with `localized(...)[0]` from one `criteria_texts` call; keep `value`/`label` and the order.
- [X] T023 [P] [US2] Add i18n keys to `ui/src/i18n/en.json` and `ui/src/i18n/es.json` under `criteria_modal`: `name_es` ("Name (Spanish)" / "Nombre (español)"), `description_es` ("Description (Spanish)" / "Descripción (español)"); and a `name_required` message if the page shows one.
- [X] T024 [US2] In `ui/src/pages/inits/criterias.astro` frontmatter: import `ui/src/data/languages.json`; compute `extraLangs` = codes other than `"en"`; append to `formFields`, after `name` and after `description` respectively, `{ key: \`name__${l}\`, label: \`criteria_modal.name_${l}\` }` and `{ key: \`description__${l}\`, label: \`criteria_modal.description_${l}\`, type: "textarea" }`; add `name__${l}` / `description__${l}` to each row of `data` from `item.names?.[l]` / `item.descriptions?.[l]`, plus `name_labels: item.names`; give the `name` column `labelsKey: "name_labels"`.
- [X] T025 [US2] In the `crud-submit` handler of `ui/src/pages/inits/criterias.astro`: build `names`/`descriptions` from the `name__<l>`/`description__<l>` form values for every extra language (send `""` for empty ones on edit so a cleared field removes the translation; omit empty ones on create) and pass them to `createCriteria`/`updateCriteria`; show the API's error detail on 400 (use `apiErrorDetail` from `ui/src/lib/api.ts` if the current `error.message` does not carry it).
- [X] T026 [US2] Check that `initCrudPage` (`ui/src/lib/crudClient.ts`) prefills the new `name__es`/`description__es` fields from `data-rows` on edit and clears them on create; fix only if it does not (it fills by `data-keys`, which T024 extends through `fieldKeys`).

**Checkpoint**: Stories 1 and 2 work together; quickstart §2 and §3.4–3.5 pass.

---

## Phase 5: User Story 3 — One store ready for the next entities (Priority: P3)

**Goal**: The store refuses anything outside a registration and behaves the same for any registered entity.

**Independent Test**: `pytest api/tests/test_translations_store.py`.

- [X] T027 [P] [US3] Create `api/tests/test_translations_store.py` against the store functions directly (with `CRITERIA` registered by importing `app.inits.internal.criteria_translations`): unregistered entity → `ValueError`; unregistered field → `ValueError`; unknown key → `ValueError`; `fr` → `ValueError`; `en` → `ValueError`; over-long value → `ValueError`; a failing batch writes **nothing** even when its first entry was valid; set → stored; same value again → no `updated_at` change; blank → `is_active False`; set again → same row reactivated; `texts_for` with `[]` issues no query; `with_defaults` puts `en` from the column and never overrides it with a stored row; `register_entity` twice with the same entity is harmless.

**Checkpoint**: All three stories pass their tests.

---

## Phase 5b: User Story 2 revised — criteria administration as a matrix (2026-12-14)

**Goal**: Replace the dialog fields "Name (Spanish)" / "Description (Spanish)" (T023–T026) with the list-values layout the user asked for: one block per criterion, one row per language (research R9, revised).

- [X] T034 [US2] Add `CriteriaMatrixEntry`, `CriteriaListOption`, `CriteriaMatrix`, `CriteriaMatrixSave` to `api/app/inits/internal/models.py`.
- [X] T035 [US2] Create `api/app/inits/internal/criteria_matrix.py`: `get_matrix` (active criteria by created_at/code, texts in every language, active lists of type CRITERIA, three queries) and `save_matrix` (validate the whole set first; create, update, deactivate the left-out, reactivate the returning; set or clear every non-default language through `apply_criteria_texts`; one commit).
- [X] T036 [US2] Add `GET`/`PUT /api/criterias/matrix` to `api/app/inits/routes/criterias.py`, declared before `/{code}`; `ValueError` → rollback + 400.
- [X] T037 [P] [US2] Create `api/tests/test_inits_criteria_matrix.py` (shape, route order, create/update/translate, deactivate keeping texts, reactivate, clear a translation, clear the default description, seven invalid sets writing nothing, 403 without edit or read).
- [X] T038 [P] [US2] Add `getCriteriaMatrix`/`saveCriteriaMatrix` to `ui/src/lib/criterias.ts` and the `CriteriaMatrix`/`CriteriaMatrixEntry` types to `ui/src/types/api.ts`.
- [X] T039 [US2] Create `ui/src/components/svelte/CriteriaMatrix.svelte` from `ListValueMatrix.svelte`'s layout (summary card, search, language filter, *New criterion*, per-language rows with tag, name and description, code and scale on the first row, trash, amber/red row markers, sticky save bar, "Discard changes?" dialog, beforeunload guard).
- [X] T040 [US2] Rewrite `ui/src/pages/inits/criterias.astro` to mount `CriteriaMatrix` (the DataTable + CrudModal page is replaced; the single-row routes stay).
- [X] T041 [P] [US2] i18n: add `criteria_matrix.*` (39 keys) to `en.json` and `es.json`; remove `criteria_modal.name_es`/`description_es`. Revert the `labelsKey`-on-`title` change in `DataTableCellValue.astro` / `types/datatable.ts`, which no page uses any more.
- [X] T042 Verify: full suite (921 passed), `bun run build`, SSR of `/inits/criterias`, and a live `PUT /api/criterias/matrix` round trip as admin (identical set → unchanged; Spanish name changed → seen by `/diagnosis-form`; restored).

---

## Phase 6: Polish & Cross-Cutting

- [X] T028 Run the full suite `docker compose exec -T api uv run pytest -q` (baseline 878 passed) and `make test`; record the new count.
- [X] T029 Apply `specs/011-config-translations/provisioned-db.sql` to the local dev DB (`docker compose exec -T db psql …`), run it a second time to confirm it is idempotent, then go through quickstart §2 with `curl` as `admin` and `santiago.marin`; restore any text changed.
- [X] T030 [P] Run `bun run build` in `ui/` and confirm no new `astro check` errors beyond the known baseline.
- [ ] T031 Manual browser pass per quickstart §3 (Propose, Diagnose, Modify, both initiative details, criteria admin); if not possible, say so in the PR and the CHANGELOG entry. **Pending: not done by the agent (no browser); recorded in the CHANGELOG entry.**
- [X] T032 [P] Document the recipe for adding the next translatable entity (register in the owning domain's `internal/`, add `names`/`descriptions` to its reads/writes, render with `labelIn`) in `api/CLAUDE.md` and the "Established patterns" section of `memory/MEMORY.md`; add a decisions-log row for the shared `translations` store and a P2 "Known blockers" follow-up for migrating categories/features/options/profiles/roles/dimensions/parameter labels.
- [X] T033 Add one rollup entry to the top of `memory/CHANGELOG.md` (`## YYYY-MM-DD HH:MM — …`, time from `date '+%Y-%m-%d %H:%M'`) covering the feature, with the files affected.

---

## Dependencies & Execution Order

- **Phase 1 (T001–T003)**: no dependencies. T002/T003 can start together after T001's column list is fixed.
- **Phase 2 (T004–T011)**: T004 → T005, T006, T007 (same file, in order) → T008 → T009. T010 and T011 are independent of T004–T009. **Blocks every story.**
- **US1 (T012–T017)**: needs Phase 2. T015 before the US1 tests can pass; T016/T017 need T011.
- **US2 (T018–T026)**: needs Phase 2; independent of US1 on the API side. T019 → T020 → T021 → T022 (same file). T024 → T025 → T026 (same file/flow). T023 any time.
- **US3 (T027)**: needs Phase 2 only.
- **Polish (T028–T033)**: after the stories wanted for the release.

### Story independence

- US1 works on the seed data without US2 (translations come from T002).
- US2 works without US1's UI: the admin can maintain texts that only the API returns.
- US3 is tests over Phase 2 and can be written first.

## Parallel Opportunities

- T002 ∥ T003 (different files).
- T010 ∥ T011 ∥ T004–T009 (Python models, TS types, store).
- T012 ∥ T013 ∥ T014 ∥ T018 ∥ T027 (separate test files; T012/T013 share `inits_helpers.py` only for the new `mk_translation` helper — add it first).
- T016 (Svelte) ∥ T019–T022 (Python routes) ∥ T023 (i18n).
- T030 ∥ T032.

### Parallel example: User Story 1

```text
T012 diagnostics tests       → api/tests/test_inits_diagnostics.py
T013 diagnosis-form test     → api/tests/test_inits_diagnosis.py
T014 statement-counter test  → api/tests/test_inits_diagnostics_queries.py (or similar)
T016 DiagnosisTable          → ui/src/components/svelte/DiagnosisTable.svelte
```

## Implementation Strategy

1. **MVP = Phase 1 + Phase 2 + US1.** Spanish speakers see the criteria in Spanish on every diagnosis screen, from the seed. Ship-ready on its own.
2. **Add US2** so administrators can maintain and extend the texts without SQL.
3. **US3** hardens the store for the next entities; write T027 early, since it is the store's own acceptance test.
4. Polish: full suite, provisioned-DB run, docs and CHANGELOG.

## Implementation notes (2026-12-14)

- T012–T014 were written in a new file, `api/tests/test_inits_diagnosis_translations.py`, instead of adding to `test_inits_diagnostics.py` / `test_inits_criteria_validation.py`, so no existing test file changed except `inits_helpers.py` (new `mk_translation`).
- T008 needed no `main.py` change: `app.main` imports the criteria router, which imports `criteria_translations` → `app.internal.translations`, so the `Translation` table is in the metadata.
- T017: no other component prints a criterion's name or description; every diagnosis screen goes through `DiagnosisTable`.
- T024 first required `labelsKey` on `as: "title"` columns in `DataTableCellValue.astro`; that change was reverted with the matrix revision (Phase 5b), since no page uses it.
- T023–T026 were superseded by Phase 5b (the user did not want "Name (Spanish)" / "Description (Spanish)" fields in the dialog).
- Suite: 878 → 911 passed (33 new tests), then 921 with the matrix revision (10 more).
