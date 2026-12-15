# Implementation Plan: Configuration Translations (starting with Diagnosis Criteria)

**Branch**: `011-config-translations` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-config-translations/spec.md`

## Summary

Add one shared translation store for configuration texts and make the diagnosis criteria its first adopter. A new `translations` table (entity, entity_key, field, lang, value) holds the non-default languages; the criteria's own `name`/`description` stay the English default and fallback. A registry in `api/app/internal/translations.py` validates entity, field, language, length and key existence, reads every translation of a set of keys in one query, and writes inside the caller's transaction. Criteria and diagnosis responses gain additive `names`/`descriptions` dicts (every language, default included), criteria writes accept them for non-default languages, and `DiagnosisTable.svelte` renders them through `labelIn` under its existing `langTick`, which covers the five diagnosis screens. The criteria administration is one editable table like the list-values matrix (one block per criterion, one row per language), saved as a full set through `GET`/`PUT /api/criterias/matrix` (research R9, revised after the user's review). Seed: Spanish for the six criteria.

## Technical Context

**Language/Version**: Python ≥3.14 (API, `uv`); TypeScript, Astro 5 + Svelte 5 (UI, Bun)

**Primary Dependencies**: FastAPI, SQLModel/SQLAlchemy; Astro, Svelte 5 (manual `mount()`), Tailwind

**Storage**: PostgreSQL 18, ordered SQL files in `db/sql/` (tests: SQLite through `conftest.py`)

**Testing**: pytest in the API container (`docker compose exec -T api uv run pytest -q`, baseline 878/0); `make test`; manual browser check per quickstart

**Target Platform**: Docker Compose locally; Vercel (API serverless via Mangum) + Neon

**Project Type**: Web application (modular monolith: `api/`, `ui/`, `db/`)

**Performance Goals**: Language switch repaints with no request (SC-002); reads add one bounded query each

**Constraints**: Constitution II (additive contract only); no N+1; SSR cannot see the language (lives in `localStorage`), so pages render English first and repaint

**Scale/Scope**: 6 criteria × 2 fields × 1 extra language = 12 rows now; the whole configuration set later is in the hundreds

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the design complies | Status |
|---|---|---|
| **I. Modular monolith boundaries** | The store is cross-domain, so it lives in `api/app/internal/translations.py`; `internal` never imports a domain — `inits` registers `CRITERIA` itself (`inits/internal/criteria_translations.py`). No per-domain copy of the plumbing; later entities register instead of building their own table. | ✅ |
| **II. API-first contract stability** | Only new keys (`names`, `descriptions`, `labels`) on reads and optional new keys on writes. `name`/`description` keep their meaning and are not localized by `lang`. `skip`/`limit` and order unchanged. Changing `response_model` from `Criteria` to `CriteriaRead` (a superset) adds keys only. | ✅ |
| **III. Risk-based testing** | Contract and migration change → automated tests: store unit tests (validation, upsert, logical delete, one query), criteria route tests (read/write/400s/atomicity/403), diagnosis read tests (`names` present, existing keys unchanged), a statement-counter test. UI part verified manually per quickstart. | ✅ |
| **IV. Security & secret hygiene** | No auth change. Translation writes reuse the criteria edit privilege (`INITS/CRITERIAS`, `can_edit=True`); no new privilege, no generic write endpoint. | ✅ |
| **V. Performance & operability** | One extra query per read (`texts_for`), not one per row; managed session from `inits/internal/dependencies`; additive DDL with a provisioned-DB script; `make up` path unchanged. | ✅ |
| **Established Domain Patterns** | None of the three (per-resource permissions, same-row versioning, actions substrate) apply: translations are configuration, not owned resources or workflow. The store follows the list-values convention (one row per language, logical delete). | ✅ N/A |

**Post-design re-check (after Phase 1)**: unchanged, all pass. No Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/011-config-translations/
├── spec.md
├── plan.md               # this file
├── research.md           # R1–R11 + Spanish seed texts
├── data-model.md
├── contracts/
│   └── criteria-api.md
├── quickstart.md
├── provisioned-db.sql    # written in implementation
├── checklists/requirements.md
└── tasks.md              # /speckit-tasks
```

### Source Code (repository root)

```text
db/sql/
├── 11-admin-ddl.sql                    # + CREATE TABLE translations
└── 52-inits-insert.sql                 # + 12 Spanish rows for the criteria

api/app/
├── internal/translations.py            # NEW: constants, registry, texts_for, with_defaults, apply_texts, Translation model
├── inits/internal/
│   ├── criteria_translations.py        # NEW: registers CRITERIA; helpers to build CriteriaRead/row dicts
│   ├── criteria_matrix.py              # NEW: GET/PUT matrix for the administration (full set, one transaction)
│   ├── models.py                       # + CriteriaRead, names/descriptions on Create/Update/DiagnosticRow
│   └── diagnostics_service.py          # + one texts_for call in get_diagnostics and diagnosis_form
└── inits/routes/criterias.py           # response_model CriteriaRead; writes apply_texts before the single commit; select + labels

api/tests/
├── test_translations_store.py          # NEW (Story 3)
├── test_inits_criteria_translations.py # NEW (Story 2 + contract)
├── test_inits_criteria_matrix.py       # NEW (Story 2: GET/PUT /api/criterias/matrix)
└── test_inits_diagnostics.py           # + names/descriptions assertions (new tests, existing untouched)

ui/src/
├── types/api.ts                        # optional names/descriptions/labels
├── components/svelte/DiagnosisTable.svelte   # labelIn(row.names…) under langTick
├── components/svelte/CriteriaMatrix.svelte  # the criteria administration, ListValueMatrix layout (R9)
├── pages/inits/criterias.astro         # mounts CriteriaMatrix (DataTable + CrudModal page replaced)
└── i18n/{en,es}.json                   # criteria_matrix.*
```

**Structure Decision**: Web application layout already used by the repo. Shared logic in `api/app/internal`, criteria specifics in the owning `inits` domain, one UI component change that serves five screens, and the criteria page rebuilt as a matrix like the list-values page (R9).

## Complexity Tracking

No violations.
