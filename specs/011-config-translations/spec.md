# Feature Specification: Configuration Translations (starting with Diagnosis Criteria)

**Feature Branch**: `011-config-translations`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Translation of configuration data through one generic translation store, starting with the diagnosis criteria. SynapxIA already translates the fixed interface text and the list values (one row per language, following the language switcher). What is missing are the configuration texts an administrator defines and everyone sees (criteria, categories, features, modules/options, profiles, roles, dimensions, dashboard parameter labels): today they have a single name/description. Content written by users (assets, initiatives, processes, dashboards, comments) and proper names (teams, business units) stay out: they are not translated in the data model. One generic translation store (entity, key, field, language, text), not one per entity, with shared backend plumbing, one administration pattern and the existing UI language pattern. The current name/description stay as the default text and the fallback when a translation is missing; no existing contract loses or renames a key. The store validates that the entity and key exist. The design must not assume only two languages. First delivery: only the criteria (name and description), shown in the chosen language in Diagnosis, Propose, Modify, the initiative detail and the criteria administration, and edited per language from that administration. Seed with Spanish for the six criteria. Other entities move over in later deliveries."

## Context

How SynapxIA handles languages today:

- **Fixed interface text** (buttons, titles, messages) is translated in the UI's own dictionaries (English and Spanish).
- **List values** (statuses, types, priorities, criterion scales) are stored once per language and follow the header language switcher without reloading the page.
- **Configuration texts** that an administrator defines and every user reads (the diagnosis criteria, asset categories and features, menu modules and options, profiles, roles, dimensions, dashboard parameter labels) have **one name and one description**, in one language. A Spanish-speaking reviewer filling in a diagnosis sees "Clarity and maturity of the need" while every other label on the page is in Spanish.

Menu modules and options are a partial exception: the seeded ones are translated through keys in the interface dictionaries, but an option an administrator creates at runtime has no key and stays in one language. This shows the need for a store the administrator can fill without a code change.

**What is never translated in the data model:** content users write (assets, initiatives, processes, dashboards, comments, feedback). It is written in its author's language. Proper names (teams, business units) are not translated either.

This feature introduces **one translation store shared by every configuration entity** and moves the **diagnosis criteria** onto it as the first adopter. The six seeded criteria are: Clarity and maturity of the need, Support objective, Technical and functional complexity, Data and integrations, Operational risk and impact, Sustainability and expected adoption level.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the diagnosis criteria in my language (Priority: P1)

A proposer, a reviewer or an initiative owner who works in Spanish switches the header language to Spanish. Every place that shows a diagnosis criterion (the Propose Initiative diagnosis step, the Diagnose page, the Modify page, the initiative detail in Explore Initiatives and in Initiative Management) shows the criterion's name and description in Spanish. Switching back to English shows them in English, without reloading the page.

**Why this priority**: This is the reason the feature exists. The diagnosis is the one place where people read the criteria carefully and score against them, and a half-translated page makes the scoring harder for Spanish speakers. It also delivers value on its own once the six seeded criteria carry Spanish text, even before an administrator edits anything.

**Independent Test**: With the seed loaded, open a diagnosis as a reviewer, switch the language to Spanish and back, and check that every criterion name and description follows the switch, while the answers already chosen stay selected.

**Acceptance Scenarios**:

1. **Given** the six criteria have Spanish translations, **When** a reviewer opens the Diagnose page with the language set to Spanish, **Then** every criterion name and description appears in Spanish.
2. **Given** a reviewer has chosen answers on the Diagnose page, **When** they switch the language from Spanish to English, **Then** the criterion names and descriptions change to English, the chosen answers stay chosen, and no page reload happens.
3. **Given** a criterion has no Spanish translation, **When** a user views it with the language set to Spanish, **Then** the criterion's default text (English) is shown in its place, never an empty label.
4. **Given** a criterion has a Spanish name but no Spanish description, **When** a user views it in Spanish, **Then** the name is in Spanish and the description falls back to the default text.
5. **Given** an initiative whose diagnosis was saved in the past, **When** its detail is opened in Spanish, **Then** the criteria show their current Spanish names (the translation is not frozen into the saved diagnosis).

---

### User Story 2 - Maintain a criterion's text in every language (Priority: P2)

An administrator opens the criteria administration (`/inits/criterias`) and edits the criteria the same way list values are edited on the list administration: one table, one block per criterion, and inside it one row per offered language, each with its language tag, the name and the description in that language. Saving applies the texts immediately everywhere the criterion appears.

*(Revised 2026-12-14 after the user's review: a dialog with fields labeled "Name (Spanish)" / "Description (Spanish)" was not wanted.)*

**Why this priority**: Without it, translations can only come from the seed, so new criteria or reworded ones stay in one language. It depends on Story 1 being visible to be worth anything, so it comes second.

**Independent Test**: As an administrator, edit the Spanish name of one criterion, save, then open a diagnosis in Spanish and check the new name; clear the Spanish description, save, and check that the English one appears in its place.

**Acceptance Scenarios**:

1. **Given** an administrator opens the criteria administration, **When** it loads, **Then** every criterion shows one row per offered language with its tag, prefilled with the stored name and description, missing translations left empty and counted as "missing a translation".
2. **Given** an administrator changes the Spanish name and saves, **When** any user then views that criterion in Spanish, **Then** the new name is shown.
3. **Given** an administrator clears a translation and saves, **When** a user views the criterion in that language, **Then** the default text is shown.
4. **Given** an administrator adds a new criterion with names in English and Spanish, **When** the save succeeds, **Then** both are stored together, and if any row is invalid nothing is stored.
5. **Given** an administrator leaves the default-language name empty, **When** they try to save, **Then** the row is marked and the save is refused, because the default name is the fallback for every language.
6. **Given** the administration table, **When** the language filter is set to one language, **Then** only that language's rows are shown, so one translation can be reviewed across all criteria.
7. **Given** a user without edit rights on criteria, **When** they try to save, **Then** the change is refused.
8. **Given** unsaved changes, **When** the administrator leaves the page, **Then** they are asked to discard or keep editing.

---

### User Story 3 - One store ready for the next entities (Priority: P3)

A developer adding translations to the next configuration entity (for example asset categories) registers that entity and the fields it translates, and gets storage, validation, the per-language reads and the administration editing pattern without building a new store or a new screen pattern.

**Why this priority**: It has no direct user value in this delivery, but it is the reason for choosing one generic store. Getting it wrong would push the next entities into separate, duplicated mechanisms.

**Independent Test**: Through the shared store, try to save a translation for an entity that is not registered, for a field that is not registered, and for a key that does not exist, and check that each is refused; check that a registered entity with an existing key is accepted.

**Acceptance Scenarios**:

1. **Given** only criteria are registered, **When** a translation is submitted for an unregistered entity, **Then** it is refused.
2. **Given** criteria register the fields name and description, **When** a translation is submitted for any other field, **Then** it is refused.
3. **Given** a translation for a criterion code that does not exist, **When** it is submitted, **Then** it is refused.
4. **Given** a translation for a language the platform does not offer, **When** it is submitted, **Then** it is refused.

---

### Edge Cases

- **Language with no translation at all** (for example a third language added later): every criterion shows its default text in that language until someone translates it.
- **Text only whitespace**: treated as empty, which means "no translation" and falls back.
- **Text longer than the field allows**: refused with a clear message; translated texts have the same limits as the default text (name 100 characters, description 500).
- **Criterion deactivated**: its translations are kept with it, so reactivating it restores them; a deactivated criterion is not shown where it was hidden before.
- **Criterion code changed**: codes are permanent today, so translations stay attached; nothing new is needed.
- **Two administrators save the same criterion at once**: the last save wins, as with the rest of the criteria fields today.
- **Ordering**: lists of criteria keep their current order (by default name); the order does not change with the language.
- **Server-rendered pages**: the server cannot see the chosen language (it lives in the browser), so a page may first render the default text and switch to the chosen language once it loads, as list values already do.
- **Existing integrations reading criteria**: keep receiving the same keys with the same meaning; the per-language texts are extra keys they can ignore.

## Requirements *(mandatory)*

### Functional Requirements

**Translation store (shared)**

- **FR-001**: The system MUST keep configuration translations in one shared store, where each translation identifies the entity type, the record's key, the field, the language and the text.
- **FR-002**: The store MUST accept translations only for registered entity types and, for each, only the fields registered as translatable. In this delivery the only registration is criteria with name and description.
- **FR-003**: The store MUST refuse a translation whose record key does not exist for that entity type.
- **FR-004**: The store MUST refuse a translation for a language the platform does not offer. The set of offered languages MUST be defined in one place and MUST NOT be limited to two in the design.
- **FR-005**: The store MUST hold at most one text per entity type, key, field and language.
- **FR-006**: Saving an empty or whitespace-only text MUST remove that translation, so the default text applies.
- **FR-007**: Translated texts MUST respect the same length limits as the record's default text for that field.
- **FR-008**: Reads that return translations MUST fetch them for all records in the response in a bounded number of lookups, not one per record.

**Default text and fallback**

- **FR-009**: A criterion's existing name and description MUST remain its default text, in the default language (English), and MUST remain required/optional exactly as today.
- **FR-010**: When a text is shown in a language, the system MUST use that language's translation if one exists, otherwise the default text.
- **FR-011**: Every existing criteria and diagnosis response MUST keep all its current keys with their current meaning; per-language texts MUST be added as new keys only.

**Showing criteria in the chosen language**

- **FR-012**: Every response that carries a criterion's name or description to the interface MUST also carry that criterion's texts in every language that has one, so the interface can switch language without a new request.
- **FR-013**: The criterion name and description MUST follow the header language switcher on: the Propose Initiative diagnosis step, the Diagnose page, the Modify page, the initiative detail in Explore Initiatives, the initiative detail in Initiative Management, and the criteria administration list.
- **FR-014**: Switching language MUST NOT lose answers or edits already entered on the page.

**Maintaining translations**

- **FR-015**: The criteria administration MUST let a user with edit rights on criteria see and edit, in one table, every criterion's code (new criteria only), scale list, and name and description in every offered language, with one row per language as in the list-values administration.
- **FR-016**: Saving the administration MUST store every criterion's default fields and all their translations together: either everything is saved or nothing is. A criterion removed from the table is deactivated, not deleted.
- **FR-017**: Editing translations MUST require the same right as editing the criterion itself; users without it MUST be refused.
- **FR-018**: Removing (deactivating) a criterion MUST keep its translations.

**Seed**

- **FR-019**: The initial data MUST include Spanish names and descriptions for the six seeded criteria.
- **FR-020**: Already provisioned databases MUST be able to receive the store and the Spanish criteria texts through a script that does not change existing data.

### Key Entities

- **Translation**: one text for one field of one configuration record in one language. Identified by entity type (for example Criterion), record key (the criterion's code), field (name or description) and language. Holds the text and the usual active/timestamp information.
- **Translatable entity registration**: the declaration that an entity type can be translated, which fields, and how to check that a key exists. Criteria are the only registration in this delivery.
- **Offered language**: a language the platform's switcher offers (today English and Spanish). English is the default language, held in the records' own columns.
- **Criterion** (existing): code, name, description, scale list, active flag. Its name and description are the default text and the fallback.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With the language set to Spanish, 100% of the criterion names and descriptions shown on the six screens listed in FR-013 appear in Spanish for the six seeded criteria.
- **SC-002**: Switching language updates every criterion text on the current page in under one second, with no page reload and no lost input.
- **SC-003**: No criterion text is ever shown empty: in 100% of cases where a translation is missing, the default text is shown.
- **SC-004**: An administrator can translate a criterion's name and description into Spanish in under one minute from the criteria administration.
- **SC-005**: Every existing consumer of the criteria and diagnosis reads keeps working unchanged (all existing automated tests pass without modification).
- **SC-006**: Adding translations for a second entity type requires no new storage table and no new screen pattern, only a registration and the screens that show it.

## Assumptions

- **Default language is English.** The criteria's existing name and description hold the English text, so the store only needs rows for the other languages. If an administrator writes an English "translation", it is not stored separately: the English text is the default fields.
- **Offered languages** are those of the header switcher (English and Spanish today). Adding a language later means adding it to that single definition, plus the interface dictionaries; no change to the store.
- **Who edits**: the same users who can edit criteria today (the existing criteria edit right), so no new privilege is seeded.
- **Translations are optional.** A criterion can be created or kept in the default language only; nothing forces every language to be filled.
- **Scope of this delivery**: only criteria. Categories, features, modules/options, profiles, roles, dimensions and dashboard parameter labels are moved in later deliveries; the menu-option dictionary keys stay as they are until then.
- **The administration editing layout** is the list-values matrix (`/admin/list_items`): one table, one block per criterion, one row per language (decided by the user on 2026-12-14).
- **User-written content** is out of scope; if it ever needs translation, it would be translated on request (for example by AI), not stored per language.
- **Machine translation** of configuration texts is out of scope: administrators write the translations.
- **The criterion scale answers** (the list values each criterion is scored on) are already translated as list values and are not affected.
