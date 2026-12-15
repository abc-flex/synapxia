# Quickstart: Configuration Translations (011)

How to check the feature end to end. Contract details: [contracts/criteria-api.md](contracts/criteria-api.md); data: [data-model.md](data-model.md).

## Prerequisites

- Stack running: `make dev`.
- A fresh volume (`make rebuild`) **or** the provisioned-DB script run once:
  `docker compose exec -T db psql -U $DB_USER -d $DB_NAME < specs/011-config-translations/provisioned-db.sql`
- Accounts: `admin` (criteria edit), `santiago.marin` (REVIEWER, no `INITS/CRITERIAS`), `adriana.velez` (COLLABORATOR).

## 1. Automated tests

```bash
docker compose exec -T api uv run pytest -q
make test
```

Expected: the whole suite passes (baseline 878 + the new tests); no existing test modified (SC-005).

## 2. API checks (as `admin`, token in `$T`)

| Call | Expected |
|---|---|
| `GET /api/criterias/` | Six rows; each has `names.en`, `names.es`, `descriptions.en`, `descriptions.es`; `name` still English. |
| `PUT /api/criterias/COMPLEXITY` `{"names":{"es":"Complejidad"}}` | 200, `names.es = "Complejidad"`, `description`/`descriptions` unchanged. |
| `PUT /api/criterias/COMPLEXITY` `{"descriptions":{"es":"  "}}` | 200, `descriptions` has no `es`. |
| `PUT /api/criterias/COMPLEXITY` `{"names":{"en":"X"}}` | 400, nothing changed. |
| `PUT /api/criterias/COMPLEXITY` `{"names":{"fr":"X"}}` | 400. |
| `POST /api/criterias/` with `names.es` of 101 characters | 400, criterion **not** created. |
| `DELETE /api/criterias/COMPLEXITY`, then read the `translations` table | Rows still there (reactivate the criterion afterwards). |
| `GET /api/initiatives/diagnosis-form?lang=es` as `santiago.marin` | Each item carries `names`/`descriptions` with `es`. |

Restore the Spanish texts afterwards (re-run the seed `INSERT` or PUT them back).

## 3. Browser checks

1. As `adriana.velez`, open **Propose Initiative**, go to the Diagnosis step, pick two answers, switch the header language to Spanish and back. Names and descriptions switch; the answers stay (Story 1, SC-002).
2. As `santiago.marin`, open a pending **Diagnose** page in Spanish: criteria in Spanish.
3. Open an initiative's detail in **Explore Initiatives** and in **Initiative Management** in Spanish: Diagnosis Questions in Spanish.
4. As `admin`, open **Criterias**: one block per criterion with an `EN` and an `ES` row (name and description), the scale list on the first row, "0 missing a translation". Change the Spanish name of one criterion: the row turns amber and the save bar appears. Save, reopen a diagnosis in Spanish: new name shown. Clear it, save: English shown (Story 2).
5. Set the language filter to Español: only the `ES` rows remain. Clear an English name: the row is marked red and Save is disabled.
6. *New criterion*: enter a code, pick a scale, English and Spanish names, save; it appears at the end of the diagnosis forms. Remove it with the trash button and save (it is deactivated).
7. With unsaved changes, click a sidebar link: the "Discard changes?" dialog appears.
